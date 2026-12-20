
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';

import { useAuth } from '@/contexts/auth-context';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  type Business,
  getMyBusinesses,
  setBusinessActive,
} from '@/data/market-store';

const COLORS = Colors.light;

export default function BusinessManagementScreen() {
  const { loading: authLoading, isAuthenticated, isGuest } = useAuth();

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const canManageBusinesses = isAuthenticated && !isGuest;

  const loadBusinesses = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);

    setLoadError(null);

    try {
      const result = await getMyBusinesses();
      setBusinesses(result);
    } catch (error) {
      console.error('Error al cargar comercios:', error);

      setLoadError(
        error instanceof Error
          ? error.message
          : 'No se pudieron cargar tus comercios.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (authLoading) return;

      if (canManageBusinesses) {
        loadBusinesses();
      } else {
        setBusinesses([]);
        setLoadError(null);
        setLoading(false);
        setRefreshing(false);
      }
    }, [authLoading, canManageBusinesses, loadBusinesses]),
  );

  const handleRefresh = useCallback(() => {
    if (!canManageBusinesses || refreshing) return;

    setRefreshing(true);
    loadBusinesses(false);
  }, [canManageBusinesses, refreshing, loadBusinesses]);

  const handleToggleActive = (business: Business) => {
    if (updatingId) return;

    const nextActive = !business.is_active;

    Alert.alert(
      nextActive ? 'Activar comercio' : 'Desactivar comercio',
      nextActive
        ? 'Tu comercio volverá a estar visible públicamente en Mercado.'
        : 'Tu comercio dejará de aparecer públicamente en Mercado. Sus publicaciones tampoco estarán visibles.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: nextActive ? 'Activar' : 'Desactivar',
          onPress: async () => {
            if (updatingId) return;

            setUpdatingId(business.id);

            try {
              await setBusinessActive(business.id, nextActive);

              setBusinesses((current) =>
                current.map((item) =>
                  item.id === business.id
                    ? { ...item, is_active: nextActive }
                    : item,
                ),
              );
            } catch (error) {
              console.error('Error al cambiar estado del comercio:', error);

              Alert.alert(
                'No se pudo actualizar',
                error instanceof Error
                  ? error.message
                  : 'No se pudo actualizar el estado del comercio.',
              );
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ],
    );
  };

  const renderBusiness = ({ item }: { item: Business }) => {
    const isUpdating = updatingId === item.id;
    const anotherBusinessIsUpdating =
      updatingId !== null && updatingId !== item.id;

    return (
      <View style={styles.businessCard}>
        {item.cover_url ? (
          <Image
            source={{ uri: item.cover_url }}
            style={styles.coverImage}
          />
        ) : (
          <View style={styles.coverPlaceholder}>
            <Ionicons
              name="storefront-outline"
              size={34}
              color={COLORS.primary}
            />
          </View>
        )}

        <View style={styles.businessHeader}>
          {item.logo_url ? (
            <Image
              source={{ uri: item.logo_url }}
              style={styles.businessLogo}
            />
          ) : (
            <View style={styles.businessIcon}>
              <Ionicons
                name="storefront-outline"
                size={25}
                color={COLORS.primary}
              />
            </View>
          )}

          <View style={styles.businessInfo}>
            <Text style={styles.businessName} numberOfLines={1}>
              {item.name}
            </Text>

            <Text style={styles.businessCategory} numberOfLines={1}>
              {item.category || 'Comercio'}
            </Text>

            {!!item.city && (
              <View style={styles.locationRow}>
                <Ionicons
                  name="location-outline"
                  size={13}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.locationText} numberOfLines={1}>
                  {item.city}
                </Text>
              </View>
            )}
          </View>

          <View
            style={[
              styles.statusBadge,
              item.is_active ? styles.activeBadge : styles.inactiveBadge,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                item.is_active ? styles.activeDot : styles.inactiveDot,
              ]}
            />
            <Text
              style={[
                styles.statusText,
                item.is_active ? styles.activeText : styles.inactiveText,
              ]}
            >
              {item.is_active ? 'Activo' : 'Inactivo'}
            </Text>
          </View>
        </View>

        {!!item.description && (
          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>
        )}

        {!!item.address && (
          <View style={styles.detailRow}>
            <Ionicons
              name="navigate-outline"
              size={15}
              color={COLORS.textSecondary}
            />
            <Text style={styles.detailText} numberOfLines={1}>
              {item.address}
            </Text>
          </View>
        )}

        {!!item.hours && (
          <View style={styles.detailRow}>
            <Ionicons
              name="time-outline"
              size={15}
              color={COLORS.textSecondary}
            />
            <Text style={styles.detailText} numberOfLines={2}>
              {item.hours}
            </Text>
          </View>
        )}

        <View style={styles.cardDivider} />

        <View style={styles.actions}>
          <Pressable
            style={[
              styles.secondaryAction,
              anotherBusinessIsUpdating && styles.disabled,
            ]}
            disabled={anotherBusinessIsUpdating}
            onPress={() =>
              router.push({
                pathname: '/business/edit/[id]',
                params: { id: item.id },
              })
            }
          >
            <Ionicons
              name="create-outline"
              size={17}
              color={COLORS.primary}
            />
            <Text style={styles.secondaryActionText}>Editar</Text>
          </Pressable>

          <Pressable
            style={[
              styles.secondaryAction,
              anotherBusinessIsUpdating && styles.disabled,
            ]}
            disabled={anotherBusinessIsUpdating}
            onPress={() =>
              router.push({
                pathname: '/business/[id]/posts',
                params: { id: item.id },
              })
            }
          >
            <Ionicons
              name="albums-outline"
              size={17}
              color={COLORS.primary}
            />
            <Text style={styles.secondaryActionText}>Publicaciones</Text>
          </Pressable>

          <Pressable
            style={[
              styles.toggleAction,
              item.is_active
                ? styles.deactivateAction
                : styles.activateAction,
              anotherBusinessIsUpdating && styles.disabled,
            ]}
            disabled={isUpdating || anotherBusinessIsUpdating}
            onPress={() => handleToggleActive(item)}
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Ionicons
                name={item.is_active ? 'eye-off-outline' : 'eye-outline'}
                size={17}
                color={COLORS.primary}
              />
            )}
          </Pressable>
        </View>
      </View>
    );
  };

  if (authLoading || loading) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando comercios...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!canManageBusinesses) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={23} color={COLORS.text} />
          </Pressable>

          <Text style={styles.headerTitle}>Mis comercios</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="storefront-outline"
              size={42}
              color={COLORS.primary}
            />
          </View>

          <Text style={styles.emptyTitle}>
            Necesitás una cuenta para administrar
          </Text>

          <Text style={styles.emptyDescription}>
            Creá una cuenta o iniciá sesión para registrar tu comercio,
            publicar productos y administrar tu negocio.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => router.push('/register')}
          >
            <Text style={styles.primaryButtonText}>Crear cuenta</Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.secondaryButtonText}>Iniciar sesión</Text>
          </Pressable>

          <Pressable
            style={styles.exploreButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.exploreButtonText}>
              Seguir explorando FORMO
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={23} color={COLORS.text} />
        </Pressable>

        <Text style={styles.headerTitle}>Mis comercios</Text>

        <Pressable
          onPress={() => router.push('/business/create')}
          style={styles.headerAddButton}
          disabled={updatingId !== null}
        >
          <Ionicons name="add" size={25} color="#FFFFFF" />
        </Pressable>
      </View>

      <FlatList
        data={businesses}
        keyExtractor={(item) => item.id}
        renderItem={renderBusiness}
        contentContainerStyle={[
          styles.listContent,
          businesses.length === 0 && styles.emptyListContent,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.intro}>
            <Text style={styles.pageTitle}>Administrá tus comercios</Text>

            <Text style={styles.pageDescription}>
              Gestioná la información de tus negocios y sus publicaciones en
              Mercado.
            </Text>

            <View style={styles.countContainer}>
              <Ionicons
                name="storefront-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.countText}>
                {businesses.length}{' '}
                {businesses.length === 1
                  ? 'comercio registrado'
                  : 'comercios registrados'}
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          loadError ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={42}
                  color={COLORS.primary}
                />
              </View>

              <Text style={styles.emptyTitle}>
                No pudimos cargar tus comercios
              </Text>

              <Text style={styles.emptyDescription}>{loadError}</Text>

              <Pressable
                style={styles.primaryButton}
                onPress={() => loadBusinesses()}
              >
                <Ionicons
                  name="refresh-outline"
                  size={19}
                  color="#FFFFFF"
                />
                <Text style={styles.primaryButtonText}>Reintentar</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="storefront-outline"
                  size={42}
                  color={COLORS.primary}
                />
              </View>

              <Text style={styles.emptyTitle}>
                Todavía no tenés comercios
              </Text>

              <Text style={styles.emptyDescription}>
                Creá el perfil de tu negocio para publicar productos,
                novedades y promociones en Mercado.
              </Text>

              <Pressable
                style={styles.primaryButton}
                onPress={() => router.push('/business/create')}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>Crear mi comercio</Text>
              </Pressable>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    minHeight: 58,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.backgroundElement,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerSpacer: {
    width: 40,
  },
  headerAddButton: {
    width: 38,
    height: 38,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  listContent: {
    padding: Spacing.three,
    paddingBottom: 40,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  intro: {
    marginBottom: Spacing.three,
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 7,
  },
  pageDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  countContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: Spacing.three,
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  businessCard: {
    backgroundColor: COLORS.backgroundElement,
    borderRadius: Radius.large,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: 145,
    borderRadius: Radius.medium,
    marginBottom: Spacing.three,
    backgroundColor: COLORS.background,
  },
  coverPlaceholder: {
    width: '100%',
    height: 105,
    borderRadius: Radius.medium,
    marginBottom: Spacing.three,
    backgroundColor: `${COLORS.primary}10`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  businessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  businessIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.medium,
    backgroundColor: `${COLORS.primary}12`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  businessLogo: {
    width: 48,
    height: 48,
    borderRadius: Radius.medium,
    backgroundColor: COLORS.background,
  },
  businessInfo: {
    flex: 1,
  },
  businessName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  businessCategory: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  locationText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
  },
  activeBadge: {
    backgroundColor: '#E7F7EF',
  },
  inactiveBadge: {
    backgroundColor: '#F0F1F3',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  activeDot: {
    backgroundColor: '#219653',
  },
  inactiveDot: {
    backgroundColor: '#8A9099',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  activeText: {
    color: '#219653',
  },
  inactiveText: {
    color: '#69717D',
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginTop: Spacing.three,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 9,
  },
  detailText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: Spacing.three,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  secondaryAction: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: `${COLORS.primary}0D`,
    borderRadius: Radius.medium,
    paddingHorizontal: 7,
  },
  secondaryActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  toggleAction: {
    width: 38,
    height: 38,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deactivateAction: {
    backgroundColor: '#FFF2E8',
  },
  activateAction: {
    backgroundColor: '#E7F7EF',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  emptyIcon: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: `${COLORS.primary}12`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 22,
  },
  primaryButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 20,
    borderRadius: Radius.medium,
    backgroundColor: COLORS.primary,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryButton: {
    minHeight: 44,
    minWidth: 190,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginTop: 10,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  exploreButton: {
    padding: 12,
    marginTop: 8,
  },
  exploreButtonText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.45,
  },
});
