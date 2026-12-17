
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import {
  deleteService,
  getMyServices,
  type PublishedService,
} from '@/data/service-store';

const COLORS = {
  primary: '#6654D9',
  background: '#F7F7FC',
  white: '#FFFFFF',
  text: '#202033',
  muted: '#85859A',
  border: '#ECECF3',
  accent: '#F0EDFF',
  danger: '#D94C4C',
};

export default function MyServicesScreen() {
  const [items, setItems] = useState<PublishedService[]>([]);
  const [loading, setLoading] = useState(true);

  const loadServices = useCallback(async () => {
    try {
      const result = await getMyServices();
      setItems(result);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar tus servicios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadServices();
    }, [loadServices]),
  );

  const confirmDelete = (service: PublishedService) => {
    Alert.alert(
      'Eliminar publicación',
      `¿Querés eliminar "${service.profession}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteService(service.id);
              await loadServices();
              Alert.alert('Publicación eliminada', 'El servicio fue eliminado.');
            } catch {
              Alert.alert('Error', 'No se pudo eliminar la publicación.');
            }
          },
        },
      ],
    );
  };

  const renderService = ({ item }: { item: PublishedService }) => (
    <View style={styles.serviceCard}>
      <View style={styles.cardTop}>
        <View style={styles.serviceIcon}>
          <Text style={styles.serviceEmoji}>{item.emoji}</Text>
        </View>

        <View style={styles.serviceInfo}>
          <Text style={styles.category}>{item.category}</Text>
          <Text style={styles.serviceTitle}>{item.profession}</Text>
          <Text style={styles.provider}>{item.name}</Text>
        </View>

        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>Publicado</Text>
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Ionicons name="location-outline" size={16} color={COLORS.muted} />
          <Text style={styles.detailText}>{item.location}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="cash-outline" size={16} color={COLORS.muted} />
          <Text style={styles.detailText}>{item.price}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={styles.editButton}
          onPress={() =>
            router.push({
              pathname: '/edit-service/[id]',
              params: { id: item.id },
            } as never)
          }
        >
          <Ionicons name="create-outline" size={17} color={COLORS.primary} />
          <Text style={styles.editButtonText}>Editar</Text>
        </Pressable>

        <Pressable
          style={styles.viewButton}
          onPress={() =>
            router.push({
              pathname: '/service/[id]',
              params: { id: item.id },
            })
          }
        >
          <Ionicons name="eye-outline" size={17} color={COLORS.text} />
          <Text style={styles.viewButtonText}>Ver</Text>
        </Pressable>

        <Pressable
          style={styles.deleteButton}
          onPress={() => confirmDelete(item)}
        >
          <Ionicons name="trash-outline" size={17} color={COLORS.danger} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={styles.title}>Mis servicios</Text>
          <Text style={styles.subtitle}>
            Administrá tus publicaciones.
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando publicaciones...</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderService}
          contentContainerStyle={[
            styles.list,
            items.length === 0 && styles.emptyList,
          ]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              {items.length > 0 && (
                <Text style={styles.count}>
                  {items.length}{' '}
                  {items.length === 1 ? 'publicación' : 'publicaciones'}
                </Text>
              )}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="briefcase-outline"
                  size={38}
                  color={COLORS.primary}
                />
              </View>

              <Text style={styles.emptyTitle}>
                Todavía no publicaste servicios
              </Text>

              <Text style={styles.emptyDescription}>
                Cuando publiques un servicio, vas a poder administrarlo desde acá.
              </Text>

              <Pressable
                style={styles.publishButton}
                onPress={() => router.push('/publish')}
              >
                <Ionicons name="add" size={20} color={COLORS.white} />
                <Text style={styles.publishButtonText}>
                  Publicar un servicio
                </Text>
              </Pressable>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 17,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 13,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 23,
    fontWeight: '900',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 35,
  },
  count: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 13,
  },
  serviceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 13,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 51,
    height: 51,
    borderRadius: 15,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  serviceEmoji: {
    fontSize: 25,
  },
  serviceInfo: {
    flex: 1,
  },
  category: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  provider: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
  statusBadge: {
    backgroundColor: '#E9F7EF',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  statusText: {
    color: '#229B68',
    fontSize: 9,
    fontWeight: '800',
  },
  details: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 15,
    paddingTop: 12,
    gap: 9,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 11,
    color: COLORS.muted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 15,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    paddingVertical: 11,
  },
  editButtonText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  viewButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingVertical: 11,
  },
  viewButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },
  deleteButton: {
    width: 42,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#FFF0F0',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 12,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 60,
  },
  emptyIcon: {
    width: 85,
    height: 85,
    borderRadius: 26,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 9,
    maxWidth: 280,
  },
  publishButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 13,
    marginTop: 22,
  },
  publishButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '900',
  },
});
