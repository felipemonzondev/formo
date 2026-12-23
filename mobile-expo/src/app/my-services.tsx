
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
import { Image } from 'expo-image';

import FormoLogo from '@/components/formo-logo';
import {
  Brand,
  Colors,
  Radius,
  Spacing,
} from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import {
  deleteService,
  getMyServices,
  type PublishedService,
} from '@/data/service-store';

const C = Colors.light;

export default function MyServicesScreen() {
  const {
    loading: authLoading,
    isAuthenticated,
    accountType,
  } = useAuth();

  const [items, setItems] = useState<PublishedService[]>([]);
  const [loading, setLoading] = useState(true);

  const isProvider = isAuthenticated && accountType === 'provider';

  const loadServices = useCallback(async () => {
    if (authLoading) return;

    if (!isProvider) {
      setItems([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const result = await getMyServices();
      setItems(result);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar tus servicios.');
    } finally {
      setLoading(false);
    }
  }, [authLoading, isProvider]);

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

              Alert.alert(
                'Publicación eliminada',
                'El servicio fue eliminado correctamente.',
              );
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
          {item.avatarUrl ? (
            <Image
              source={{ uri: item.avatarUrl }}
              style={styles.serviceAvatarImage}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <Text style={styles.serviceEmoji}>{item.emoji}</Text>
          )}
        </View>

        <View style={styles.serviceInfo}>
          <Text style={styles.category}>{item.category}</Text>
          <Text style={styles.serviceTitle}>{item.profession}</Text>
          <Text style={styles.provider}>{item.name}</Text>
        </View>

        <View style={styles.statusBadge}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Publicado</Text>
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Ionicons
            name="location-outline"
            size={17}
            color={C.textSecondary}
          />
          <Text style={styles.detailText}>{item.location}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons
            name="cash-outline"
            size={17}
            color={C.textSecondary}
          />
          <Text style={styles.detailText}>{item.price}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.editButton,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            router.push({
              pathname: '/edit-service/[id]',
              params: { id: item.id },
            } as never)
          }
        >
          <Ionicons name="create-outline" size={18} color={Brand.primary} />
          <Text style={styles.editButtonText}>Editar</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.viewButton,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            router.push({
              pathname: '/service/[id]',
              params: { id: item.id },
            })
          }
        >
          <Ionicons name="eye-outline" size={18} color={C.text} />
          <Text style={styles.viewButtonText}>Ver publicación</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Eliminar ${item.profession}`}
          style={({ pressed }) => [
            styles.deleteButton,
            pressed && styles.pressed,
          ]}
          onPress={() => confirmDelete(item)}
        >
          <Ionicons name="trash-outline" size={18} color={C.danger} />
        </Pressable>
      </View>
    </View>
  );

  if (authLoading || (isProvider && loading)) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={21} color={C.text} />
          </Pressable>
          <FormoLogo size={33} />
        </View>

        <View style={styles.center}>
          <ActivityIndicator size="large" color={Brand.primary} />
          <Text style={styles.loadingText}>
            {authLoading
              ? 'Verificando tu cuenta...'
              : 'Cargando tus publicaciones...'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!isProvider) {
    const isVisitor = !isAuthenticated;

    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={21} color={C.text} />
          </Pressable>
          <FormoLogo size={33} />
        </View>

        <View style={styles.accessContainer}>
          <View style={styles.accessIcon}>
            <Ionicons
              name={isVisitor ? 'person-outline' : 'briefcase-outline'}
              size={39}
              color={Brand.primary}
            />
          </View>

          <Text style={styles.accessTitle}>
            {isVisitor
              ? 'Estás navegando como visitante'
              : 'Esta sección es para prestadores'}
          </Text>

          <Text style={styles.accessDescription}>
            {isVisitor
              ? 'Para publicar y administrar tus servicios necesitás crear una cuenta o iniciar sesión como prestador.'
              : 'La administración de servicios está disponible para las cuentas de prestadores. Podés seguir explorando FORMO con tu cuenta actual.'}
          </Text>

          {isVisitor ? (
            <>
              <Pressable
                style={styles.accessPrimaryButton}
                onPress={() => router.push('/register' as never)}
              >
                <Ionicons
                  name="person-add-outline"
                  size={19}
                  color={Brand.white}
                />
                <Text style={styles.accessPrimaryText}>
                  Crear una cuenta
                </Text>
              </Pressable>

              <Pressable
                style={styles.accessSecondaryButton}
                onPress={() => router.push('/login' as never)}
              >
                <Text style={styles.accessSecondaryText}>
                  Ya tengo una cuenta
                </Text>
              </Pressable>
            </>
          ) : null}

          <Pressable
            style={styles.exploreButton}
            onPress={() => router.replace('/explore' as never)}
          >
            <Ionicons
              name="compass-outline"
              size={19}
              color={Brand.primary}
            />
            <Text style={styles.exploreButtonText}>
              Seguir explorando servicios
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressed,
          ]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={21} color={C.text} />
        </Pressable>

        <View style={styles.headerLogo}>
          <FormoLogo size={33} />
        </View>
      </View>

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
          <View style={styles.intro}>
            <Text style={styles.eyebrow}>TU ACTIVIDAD</Text>
            <Text style={styles.title}>Mis servicios</Text>
            <Text style={styles.subtitle}>
              Administrá tus publicaciones y mantené actualizada tu oferta.
            </Text>

            {items.length > 0 && (
              <View style={styles.summaryCard}>
                <View style={styles.summaryIcon}>
                  <Ionicons
                    name="briefcase-outline"
                    size={23}
                    color={Brand.primary}
                  />
                </View>

                <View style={styles.summaryInfo}>
                  <Text style={styles.summaryNumber}>{items.length}</Text>
                  <Text style={styles.summaryLabel}>
                    {items.length === 1
                      ? 'servicio publicado'
                      : 'servicios publicados'}
                  </Text>
                </View>

                <View style={styles.summaryStatus}>
                  <View style={styles.statusDot} />
                  <Text style={styles.summaryStatusText}>Activos</Text>
                </View>
              </View>
            )}

            {items.length > 0 && (
              <Text style={styles.sectionTitle}>Tus publicaciones</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyDecoration}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="briefcase-outline"
                  size={38}
                  color={Brand.primary}
                />
              </View>

              <View style={styles.emptyPlus}>
                <Ionicons name="add" size={19} color={Brand.white} />
              </View>
            </View>

            <Text style={styles.emptyTitle}>
              Tu próximo servicio empieza acá
            </Text>

            <Text style={styles.emptyDescription}>
              Todavía no publicaste servicios. Compartí lo que sabés hacer y
              conectá con personas de Formosa que necesitan tu trabajo.
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.publishButton,
                pressed && styles.pressed,
              ]}
              onPress={() => router.push('/publish')}
            >
              <Ionicons name="add" size={20} color={Brand.white} />
              <Text style={styles.publishButtonText}>
                Publicar un servicio
              </Text>
            </Pressable>
          </View>
        }
        ListFooterComponent={
          items.length > 0 ? (
            <Pressable
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.pressed,
              ]}
              onPress={() => router.push('/publish')}
            >
              <Ionicons
                name="add-circle-outline"
                size={20}
                color={Brand.primary}
              />
              <Text style={styles.addButtonText}>Agregar otro servicio</Text>
            </Pressable>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundElement,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogo: {
    alignItems: 'flex-end',
  },
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 40,
  },
  intro: {
    paddingTop: Spacing.three,
  },
  eyebrow: {
    color: Brand.turquoise,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  title: {
    fontSize: 29,
    fontWeight: '900',
    color: Brand.navy,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: C.textSecondary,
    marginTop: 7,
    maxWidth: 310,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.backgroundElement,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: C.border,
    padding: Spacing.three,
    marginTop: Spacing.four,
    marginBottom: Spacing.four,
  },
  summaryIcon: {
    width: 47,
    height: 47,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  summaryInfo: {
    flex: 1,
  },
  summaryNumber: {
    fontSize: 23,
    fontWeight: '900',
    color: Brand.navy,
  },
  summaryLabel: {
    fontSize: 11,
    color: C.textSecondary,
    marginTop: 2,
  },
  summaryStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8F7F1',
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  summaryStatusText: {
    fontSize: 10,
    color: C.success,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Brand.navy,
    marginBottom: Spacing.three,
  },
  serviceCard: {
    backgroundColor: C.backgroundElement,
    borderRadius: Radius.large,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: Spacing.three,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  serviceAvatarImage: {
    width: '100%',
    height: '100%',
  },
  serviceEmoji: {
    fontSize: 25,
  },
  serviceInfo: {
    flex: 1,
  },
  category: {
    color: Brand.primary,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 5,
    letterSpacing: 0.5,
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: Brand.navy,
  },
  provider: {
    fontSize: 11,
    color: C.textSecondary,
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8F7F1',
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.success,
  },
  statusText: {
    color: C.success,
    fontSize: 9,
    fontWeight: '900',
  },
  details: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    marginTop: 16,
    paddingTop: 13,
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  detailText: {
    fontSize: 12,
    color: C.textSecondary,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.backgroundSelected,
    borderRadius: Radius.medium,
    paddingVertical: 12,
  },
  editButtonText: {
    color: Brand.primary,
    fontSize: 11,
    fontWeight: '900',
  },
  viewButton: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.background,
    borderRadius: Radius.medium,
    paddingVertical: 12,
  },
  viewButtonText: {
    color: C.text,
    fontSize: 11,
    fontWeight: '800',
  },
  deleteButton: {
    width: 43,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.medium,
    backgroundColor: '#FFF0F0',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 70,
    gap: 12,
  },
  loadingText: {
    color: C.textSecondary,
    fontSize: 12,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingTop: 55,
    paddingBottom: 70,
  },
  emptyDecoration: {
    position: 'relative',
    marginBottom: 25,
  },
  emptyIcon: {
    width: 94,
    height: 94,
    borderRadius: 30,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPlus: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Brand.turquoise,
    borderWidth: 3,
    borderColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: Brand.navy,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 12,
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 10,
    maxWidth: 300,
  },
  publishButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.primary,
    paddingHorizontal: 22,
    paddingVertical: 15,
    borderRadius: Radius.medium,
    marginTop: 24,
  },
  publishButtonText: {
    color: Brand.white,
    fontSize: 12,
    fontWeight: '900',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.backgroundElement,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.medium,
    paddingVertical: 15,
    marginTop: 2,
  },
  addButtonText: {
    color: Brand.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  accessContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingBottom: 45,
  },
  accessIcon: {
    width: 94,
    height: 94,
    borderRadius: 30,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
  },
  accessTitle: {
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '900',
    color: Brand.navy,
    textAlign: 'center',
  },
  accessDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: C.textSecondary,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 25,
  },
  accessPrimaryButton: {
    width: '100%',
    minHeight: 53,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: Brand.primary,
    borderRadius: Radius.medium,
  },
  accessPrimaryText: {
    color: Brand.white,
    fontSize: 13,
    fontWeight: '900',
  },
  accessSecondaryButton: {
    width: '100%',
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.backgroundElement,
  },
  accessSecondaryText: {
    color: Brand.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
    padding: 12,
  },
  exploreButtonText: {
    color: Brand.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
});
