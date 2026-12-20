
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/contexts/auth-context';
import {
  deleteEvent,
  getMyEvents,
  type FormoEvent,
} from '@/data/events-store';

const COLORS = {
  primary: '#245BDB',
  navy: '#142B4A',
  turquoise: '#19B8B0',
  background: '#F4F7FC',
  white: '#FFFFFF',
  text: '#172B4D',
  muted: '#748198',
  border: '#E5EAF2',
  lightBlue: '#EDF3FF',
  success: '#168A68',
  danger: '#D94B4B',
  warning: '#B7791F',
};

function isValidDate(value: string): boolean {
  return Number.isFinite(new Date(value).getTime());
}

function formatDate(value: string): string {
  if (!isValidDate(value)) return 'Fecha no disponible';

  return new Date(value).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusLabel(status: FormoEvent['status']): string {
  switch (status) {
    case 'published':
      return 'Publicado';
    case 'draft':
      return 'Borrador';
    case 'cancelled':
      return 'Cancelado';
    case 'completed':
      return 'Finalizado';
    default:
      return status;
  }
}

function getStatusColor(status: FormoEvent['status']): string {
  switch (status) {
    case 'published':
      return COLORS.success;
    case 'draft':
      return COLORS.warning;
    case 'cancelled':
      return COLORS.danger;
    default:
      return COLORS.muted;
  }
}

export default function MyEventsScreen() {
  const {
    user,
    isGuest,
    loading: authLoading,
  } = useAuth();

  const [events, setEvents] = useState<FormoEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const requestRef = useRef(0);
  const deletingRef = useRef<string | null>(null);

  const isAuthenticated = Boolean(user?.id && !isGuest);

  const loadEvents = useCallback(
    async (showLoader = false) => {
      if (authLoading) return;

      const requestId = ++requestRef.current;

      if (showLoader) {
        setLoading(true);
      }

      setError('');

      if (!isAuthenticated) {
        setEvents([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      try {
        const result = await getMyEvents();

        if (requestId !== requestRef.current) return;

        setEvents(result);
      } catch (err) {
        if (requestId !== requestRef.current) return;

        setEvents([]);
        setError(
          err instanceof Error
            ? err.message
            : 'No pudimos cargar tus eventos.',
        );
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [authLoading, isAuthenticated],
  );

  useFocusEffect(
    useCallback(() => {
      if (authLoading) return;

      void loadEvents(true);

      return () => {
        requestRef.current += 1;
      };
    }, [authLoading, loadEvents]),
  );

  const handleDelete = (event: FormoEvent) => {
    if (!isAuthenticated || deletingRef.current) return;

    Alert.alert(
      'Eliminar evento',
      `¿Querés eliminar "${event.title}"? Esta acción también eliminará sus inscripciones y no se puede deshacer.`,
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            if (deletingRef.current) return;

            deletingRef.current = event.id;
            setDeletingId(event.id);

            try {
              await deleteEvent(event.id);

              setEvents((current) =>
                current.filter((item) => item.id !== event.id),
              );

              Alert.alert('Evento eliminado', 'El evento fue eliminado.');
            } catch (err) {
              Alert.alert(
                'No se pudo eliminar',
                err instanceof Error
                  ? err.message
                  : 'Ocurrió un error al eliminar el evento.',
              );
            } finally {
              deletingRef.current = null;
              setDeletingId(null);
            }
          },
        },
      ],
    );
  };

  const openEvent = (event: FormoEvent) => {
    router.push({
      pathname: '/events/[id]' as never,
      params: { id: event.id },
    });
  };

  const editEvent = (event: FormoEvent) => {
    router.push({
      pathname: '/events/edit/[id]' as never,
      params: { id: event.id },
    });
  };

  const renderEvent = ({ item }: { item: FormoEvent }) => {
    const deleting = deletingId === item.id;

    return (
      <View style={styles.card}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openEvent(item)}
          disabled={Boolean(deletingId)}
        >
          <View style={styles.cardHeader}>
            <View style={styles.titleContainer}>
              <Text style={styles.eventTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.category}>{item.category}</Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                { backgroundColor: `${getStatusColor(item.status)}18` },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(item.status) },
                ]}
              >
                {getStatusLabel(item.status)}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons
              name="calendar-outline"
              size={17}
              color={COLORS.primary}
            />
            <Text style={styles.infoText}>
              {formatDate(item.startsAt)}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons
              name="location-outline"
              size={17}
              color={COLORS.primary}
            />
            <Text style={styles.infoText} numberOfLines={1}>
              {item.locationName}, {item.city}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons
              name="people-outline"
              size={17}
              color={COLORS.primary}
            />
            <Text style={styles.infoText}>
              {item.participantCount} inscriptos
              {item.capacity !== null ? ` de ${item.capacity}` : ''}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.editButton}
            activeOpacity={0.8}
            onPress={() => editEvent(item)}
            disabled={Boolean(deletingId)}
          >
            <Ionicons
              name="create-outline"
              size={17}
              color={COLORS.primary}
            />
            <Text style={styles.editButtonText}>Editar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            activeOpacity={0.8}
            onPress={() => handleDelete(item)}
            disabled={Boolean(deletingId)}
          >
            {deleting ? (
              <ActivityIndicator size="small" color={COLORS.danger} />
            ) : (
              <>
                <Ionicons
                  name="trash-outline"
                  size={17}
                  color={COLORS.danger}
                />
                <Text style={styles.deleteButtonText}>Eliminar</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (authLoading || loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.mutedText}>Cargando tus eventos...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={22}
              color={COLORS.navy}
            />
          </TouchableOpacity>

          <View style={styles.headerTextContainer}>
            <Text style={styles.eyebrow}>FORMO</Text>
            <Text style={styles.headerTitle}>Mis eventos</Text>
          </View>
        </View>

        <View style={styles.centerContent}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="person-outline"
              size={42}
              color={COLORS.primary}
            />
          </View>
          <Text style={styles.emptyTitle}>
            Estás navegando como visitante
          </Text>
          <Text style={styles.emptyDescription}>
            Para organizar y administrar eventos necesitás una cuenta.
            Iniciá sesión o registrate para continuar.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/register')}
          >
            <Text style={styles.primaryButtonText}>Crear cuenta</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.secondaryButtonText}>Iniciar sesión</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.textButton}
            onPress={() => router.replace('/events' as never)}
          >
            <Text style={styles.textButtonText}>
              Seguir explorando eventos
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color={COLORS.navy}
          />
        </TouchableOpacity>

        <View style={styles.headerTextContainer}>
          <Text style={styles.eyebrow}>FORMO</Text>
          <Text style={styles.headerTitle}>Mis eventos</Text>
          <Text style={styles.subtitle}>
            Administrá los eventos que organizás.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.createButton}
          onPress={() => router.push('/events/create' as never)}
          disabled={Boolean(deletingId)}
        >
          <Ionicons name="add" size={23} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.center}>
          <Ionicons
            name="cloud-offline-outline"
            size={45}
            color={COLORS.muted}
          />
          <Text style={styles.emptyTitle}>
            No pudimos cargar tus eventos
          </Text>
          <Text style={styles.emptyDescription}>{error}</Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => void loadEvents(true)}
          >
            <Text style={styles.primaryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          renderItem={renderEvent}
          contentContainerStyle={[
            styles.listContent,
            events.length === 0 && styles.emptyList,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                if (refreshing) return;
                setRefreshing(true);
                void loadEvents(false);
              }}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="calendar-outline"
                  size={42}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.emptyTitle}>
                Todavía no organizaste eventos
              </Text>
              <Text style={styles.emptyDescription}>
                Creá tu primer evento y compartilo con la comunidad de Formosa.
              </Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => router.push('/events/create' as never)}
              >
                <Text style={styles.primaryButtonText}>
                  Crear evento
                </Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  eyebrow: {
    color: COLORS.turquoise,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 4,
  },
  headerTitle: {
    color: COLORS.navy,
    fontSize: 25,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },
  createButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 35,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 14,
  },
  titleContainer: {
    flex: 1,
  },
  eventTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 21,
  },
  category: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 9,
  },
  infoText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 13,
    marginTop: 7,
  },
  editButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 11,
    backgroundColor: COLORS.lightBlue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  editButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  deleteButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 11,
    backgroundColor: '#FFF0F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  deleteButtonText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  mutedText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 12,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    minHeight: 380,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },
  emptyIcon: {
    width: 82,
    height: 82,
    borderRadius: 25,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 10,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 18,
  },
  primaryButton: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginTop: 10,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  textButton: {
    padding: 14,
    marginTop: 5,
  },
  textButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});

