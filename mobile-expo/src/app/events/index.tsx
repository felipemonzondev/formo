
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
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
  getEvents,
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
};

const CATEGORIES = [
  'Todos',
  'Música',
  'Deportes',
  'Cultura',
  'Gastronomía',
  'Educación',
  'Negocios',
  'Otros',
];

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('es-AR');
}

function formatEventDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';

  return date.toLocaleDateString('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function formatEventTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '--:--';

  return date.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatPrice(event: FormoEvent): string {
  if (event.price <= 0) return 'Gratis';

  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: event.currency,
    maximumFractionDigits: 0,
  }).format(event.price);
}

function getAvailablePlaces(event: FormoEvent): number | null {
  if (event.capacity === null) return null;

  return Math.max(0, event.capacity - event.participantCount);
}

function EventCard({
  event,
  onPress,
}: {
  event: FormoEvent;
  onPress: () => void;
}) {
  const availablePlaces = getAvailablePlaces(event);
  const isFull = availablePlaces !== null && availablePlaces <= 0;

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      style={styles.eventCard}
      onPress={onPress}
    >
      {event.coverUrl ? (
        <Image
          source={{ uri: event.coverUrl }}
          style={styles.eventImage}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.eventImagePlaceholder}>
          <Ionicons
            name="calendar-outline"
            size={42}
            color={COLORS.primary}
          />
          <Text style={styles.placeholderText}>EVENTOS FORMO</Text>
        </View>
      )}

      <View style={styles.eventContent}>
        <View style={styles.eventTopRow}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>
              {event.category}
            </Text>
          </View>

          <Text
            style={[
              styles.priceText,
              event.price <= 0 && styles.freePriceText,
            ]}
          >
            {formatPrice(event)}
          </Text>
        </View>

        <Text style={styles.eventTitle} numberOfLines={2}>
          {event.title}
        </Text>

        <View style={styles.infoRow}>
          <Ionicons
            name="calendar-outline"
            size={16}
            color={COLORS.primary}
          />
          <Text style={styles.infoText}>
            {formatEventDate(event.startsAt)} ·{' '}
            {formatEventTime(event.startsAt)}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="location-outline"
            size={16}
            color={COLORS.primary}
          />
          <Text style={styles.infoText} numberOfLines={1}>
            {event.locationName}, {event.city}
          </Text>
        </View>

        <View style={styles.eventFooter}>
          <View style={styles.organizerContainer}>
            <Ionicons
              name="person-circle-outline"
              size={18}
              color={COLORS.muted}
            />
            <Text style={styles.organizerText} numberOfLines={1}>
              {event.organizerName}
            </Text>
          </View>

          {availablePlaces !== null ? (
            <Text
              style={[
                styles.placesText,
                isFull && styles.fullText,
              ]}
            >
              {isFull ? 'Sin cupos' : `${availablePlaces} cupos`}
            </Text>
          ) : (
            <Text style={styles.placesText}>Sin límite</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function EventsScreen() {
  const { user, isGuest, loading: authLoading } = useAuth();

  const [events, setEvents] = useState<FormoEvent[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const requestId = useRef(0);

  const canManageEvents = Boolean(user?.id && !isGuest);

  const loadEvents = useCallback(
    async (showLoader = true) => {
      if (authLoading) return;

      const currentRequest = ++requestId.current;

      if (showLoader) setLoading(true);

      setError('');

      try {
        const result = await getEvents();

        if (currentRequest !== requestId.current) return;

        setEvents(result);
      } catch (err) {
        if (currentRequest !== requestId.current) return;

        setEvents([]);
        setError(
          err instanceof Error
            ? err.message
            : 'No pudimos cargar los eventos.',
        );
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [authLoading],
  );

  useFocusEffect(
    useCallback(() => {
      loadEvents();

      return () => {
        requestId.current += 1;
      };
    }, [loadEvents]),
  );

  const onRefresh = useCallback(() => {
    if (authLoading || refreshing) return;

    setRefreshing(true);
    loadEvents(false);
  }, [authLoading, refreshing, loadEvents]);

  const filteredEvents = events.filter((event) => {
    if (selectedCategory === 'Todos') return true;

    if (selectedCategory === 'Otros') {
      const knownCategories = CATEGORIES.filter(
        (category) => category !== 'Todos' && category !== 'Otros',
      ).map(normalizeText);

      return !knownCategories.includes(normalizeText(event.category));
    }

    return (
      normalizeText(event.category) === normalizeText(selectedCategory)
    );
  });

  const openEvent = (event: FormoEvent) => {
    router.push({
      pathname: '/events/[id]' as never,
      params: { id: event.id },
    });
  };

  const renderEvent = ({ item }: { item: FormoEvent }) => (
    <EventCard
      event={item}
      onPress={() => openEvent(item)}
    />
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerEyebrow}>FORMO</Text>
          <Text style={styles.headerTitle}>Eventos</Text>
          <Text style={styles.headerSubtitle}>
            Descubrí lo que pasa en Formosa.
          </Text>
        </View>

        <View style={styles.headerActions}>
          {canManageEvents && (
            <TouchableOpacity
              style={styles.myEventsButton}
              activeOpacity={0.85}
              onPress={() => router.push('/events/my' as never)}
            >
              <Ionicons
                name="calendar-number-outline"
                size={19}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          )}

          {!authLoading && canManageEvents && (
            <TouchableOpacity
              style={styles.createButton}
              activeOpacity={0.85}
              onPress={() => router.push('/events/create' as never)}
            >
              <Ionicons name="add" size={22} color={COLORS.white} />
              <Text style={styles.createButtonText}>Crear</Text>
            </TouchableOpacity>
          )}

          {!authLoading && !canManageEvents && (
            <TouchableOpacity
              style={styles.createButton}
              activeOpacity={0.85}
              onPress={() => router.push('/login' as never)}
            >
              <Ionicons name="person-outline" size={17} color={COLORS.white} />
              <Text style={styles.createButtonText}>Ingresar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Próximos eventos
        </Text>

        <Text style={styles.eventCount}>
          {events.length} {events.length === 1 ? 'evento' : 'eventos'}
        </Text>
      </View>

      <View style={styles.categoriesWrapper}>
        <FlatList
          horizontal
          data={CATEGORIES}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesContent}
          renderItem={({ item }) => {
            const selected = selectedCategory === item;

            return (
              <TouchableOpacity
                onPress={() => setSelectedCategory(item)}
                activeOpacity={0.8}
                style={[
                  styles.categoryChip,
                  selected && styles.categoryChipSelected,
                ]}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    selected && styles.categoryChipTextSelected,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {authLoading || loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />
          <Text style={styles.loadingText}>
            Cargando eventos...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Ionicons
            name="cloud-offline-outline"
            size={46}
            color={COLORS.muted}
          />
          <Text style={styles.emptyTitle}>
            No pudimos cargar los eventos
          </Text>
          <Text style={styles.emptyDescription}>
            {error}
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadEvents()}
          >
            <Text style={styles.retryButtonText}>
              Intentar nuevamente
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredEvents}
          keyExtractor={(item) => item.id}
          renderItem={renderEvent}
          contentContainerStyle={[
            styles.listContent,
            filteredEvents.length === 0 && styles.emptyListContent,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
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
                {selectedCategory === 'Todos'
                  ? 'Todavía no hay eventos'
                  : 'No hay eventos en esta categoría'}
              </Text>

              <Text style={styles.emptyDescription}>
                {selectedCategory === 'Todos'
                  ? 'Cuando se publiquen nuevos eventos, aparecerán acá.'
                  : 'Probá seleccionando otra categoría.'}
              </Text>

              {selectedCategory !== 'Todos' && (
                <TouchableOpacity
                  onPress={() => setSelectedCategory('Todos')}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryButtonText}>
                    Ver todos los eventos
                  </Text>
                </TouchableOpacity>
              )}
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
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerEyebrow: {
    color: COLORS.turquoise,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 5,
  },
  headerTitle: {
    color: COLORS.navy,
    fontSize: 29,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  myEventsButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButton: {
    height: 42,
    paddingHorizontal: 15,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  createButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHeader: {
    paddingHorizontal: 22,
    marginBottom: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: '800',
  },
  eventCount: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  categoriesWrapper: {
    marginBottom: 12,
  },
  categoriesContent: {
    paddingHorizontal: 22,
    gap: 9,
  },
  categoryChip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryChipText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  categoryChipTextSelected: {
    color: COLORS.white,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 5,
    paddingBottom: 35,
  },
  eventCard: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    marginBottom: 17,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  eventImage: {
    width: '100%',
    height: 165,
    backgroundColor: COLORS.lightBlue,
  },
  eventImagePlaceholder: {
    height: 165,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  placeholderText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },
  eventContent: {
    padding: 15,
  },
  eventTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  categoryBadge: {
    backgroundColor: COLORS.lightBlue,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  categoryBadgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  priceText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },
  freePriceText: {
    color: COLORS.success,
  },
  eventTitle: {
    color: COLORS.navy,
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '800',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  infoText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '500',
  },
  eventFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 7,
    paddingTop: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  organizerContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginRight: 8,
  },
  organizerText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 11,
  },
  placesText: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: '800',
  },
  fullText: {
    color: COLORS.danger,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 12,
    fontSize: 13,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    minHeight: 320,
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
    marginBottom: 18,
  },
  emptyTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 12,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  retryButton: {
    marginTop: 18,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  retryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
