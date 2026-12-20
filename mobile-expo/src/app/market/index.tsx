
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';

import FormoLogo from '@/components/formo-logo';
import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import {
  getMarketPosts,
  type MarketPost,
  type MarketPostType,
} from '@/data/market-store';

const C = {
  primary: Brand.primary,
  navy: Brand.navy,
  background: Brand.background,
  white: Brand.white,
  secondary: Colors.light.textSecondary,
  border: Colors.light.border,
  turquoise: Brand.turquoise,
};

const FILTERS: { label: string; value: MarketPostType | 'all' }[] = [
  { label: 'Todo', value: 'all' },
  { label: 'Productos', value: 'product' },
  { label: 'Promociones', value: 'promotion' },
  { label: 'Novedades', value: 'news' },
];

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es-AR')
    .trim();
}

function matchesSearch(post: MarketPost, search: string): boolean {
  if (!search) return true;

  const business = post.business;

  const searchableFields = [
    post.title,
    post.description,
    post.post_type,
    business?.name,
    business?.category,
    business?.city,
    business?.address,
  ];

  const searchableText = normalizeSearch(
    searchableFields.filter(Boolean).join(' '),
  );

  return searchableText.includes(search);
}

function formatPrice(price: number | null, currency: string): string {
  if (price === null) return 'Consultar precio';

  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency || 'ARS',
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return new Intl.NumberFormat('es-AR', {
      style: 'decimal',
      maximumFractionDigits: 0,
    }).format(price);
  }
}

function postTypeLabel(type: MarketPostType): string {
  if (type === 'product') return 'PRODUCTO';
  if (type === 'promotion') return 'PROMOCIÓN';
  return 'NOVEDAD';
}

export default function MarketScreen() {
  const [posts, setPosts] = useState<MarketPost[]>([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [filter, setFilter] = useState<MarketPostType | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const requestId = useRef(0);

  const loadPosts = useCallback(async (refresh = false) => {
    const currentRequest = ++requestId.current;

    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
      setPosts([]);
    }

    setError('');

    try {
      const result = await getMarketPosts({
        postType: filter === 'all' ? undefined : filter,
      });

      if (currentRequest !== requestId.current) return;

      setPosts(result);
    } catch (err) {
      console.error('Error al cargar Mercado:', err);

      if (currentRequest !== requestId.current) return;

      setPosts([]);
      setError(
        'No pudimos cargar las publicaciones. Intentá nuevamente.',
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [filter]);

  useFocusEffect(
    useCallback(() => {
      loadPosts();

      return () => {
        requestId.current += 1;
      };
    }, [loadPosts]),
  );

  const visiblePosts = useMemo(() => {
    const normalizedSearch = normalizeSearch(appliedSearch);

    return posts.filter((post) =>
      matchesSearch(post, normalizedSearch),
    );
  }, [posts, appliedSearch]);

  const submitSearch = () => {
    setAppliedSearch(search.trim());
  };

  const clearSearch = () => {
    setSearch('');
    setAppliedSearch('');
  };

  const renderPost = ({ item }: { item: MarketPost }) => {
    const firstMedia = item.media?.[0];
    const businessName = item.business?.name ?? 'Comercio';

    const imageUrl =
      firstMedia?.media_type === 'image'
        ? firstMedia.url
        : null;

    return (
      <Pressable
        style={({ pressed }) => [
          styles.postCard,
          pressed && styles.pressed,
        ]}
        onPress={() => router.push(`/market/${item.id}`)}
      >
        <View style={styles.postImageContainer}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.postImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons
                name={
                  firstMedia?.media_type === 'video'
                    ? 'videocam-outline'
                    : 'storefront-outline'
                }
                size={34}
                color={C.primary}
              />
            </View>
          )}

          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>
              {postTypeLabel(item.post_type)}
            </Text>
          </View>

          {(item.media?.length ?? 0) > 1 && (
            <View style={styles.mediaCount}>
              <Ionicons
                name="images-outline"
                size={12}
                color="#FFFFFF"
              />
              <Text style={styles.mediaCountText}>
                {item.media?.length}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.postInfo}>
          <Text style={styles.businessName} numberOfLines={1}>
            {businessName}
          </Text>

          <Text style={styles.postTitle} numberOfLines={2}>
            {item.title}
          </Text>

          <Text style={styles.postPrice}>
            {formatPrice(item.price, item.currency)}
          </Text>

          <View style={styles.postFooter}>
            <View style={styles.locationRow}>
              <Ionicons
                name="location-outline"
                size={13}
                color={C.secondary}
              />

              <Text style={styles.locationText} numberOfLines={1}>
                {item.business?.city || 'Formosa'}
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={17}
              color={C.primary}
            />
          </View>
        </View>
      </Pressable>
    );
  };

  const hasSearch = appliedSearch.length > 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={visiblePosts}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadPosts(true)}
            tintColor={C.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <FormoLogo size={39} />

              <Pressable
                style={styles.manageButton}
                onPress={() => router.push('/business')}
              >
                <Ionicons
                  name="storefront-outline"
                  size={18}
                  color={C.primary}
                />
                <Text style={styles.manageButtonText}>
                  Mis comercios
                </Text>
              </Pressable>
            </View>

            <View style={styles.hero}>
              <Text style={styles.eyebrow}>MERCADO LOCAL</Text>

              <Text style={styles.title}>
                Descubrí lo que ofrece Formosa.
              </Text>

              <Text style={styles.subtitle}>
                Productos, promociones y novedades de comercios locales.
              </Text>
            </View>

            <View style={styles.searchBox}>
              <Ionicons
                name="search-outline"
                size={20}
                color={C.secondary}
              />

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar productos y comercios..."
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
                returnKeyType="search"
                onSubmitEditing={submitSearch}
              />

              {search.length > 0 && (
                <Pressable
                  onPress={clearSearch}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                >
                  <Ionicons
                    name="close-circle"
                    size={19}
                    color={C.secondary}
                  />
                </Pressable>
              )}

              <Pressable
                style={styles.searchButton}
                onPress={submitSearch}
                accessibilityRole="button"
                accessibilityLabel="Buscar"
              >
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>

            <View style={styles.actions}>
              <Pressable
                style={styles.createButton}
                onPress={() => router.push('/market/create')}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={19}
                  color="#FFFFFF"
                />
                <Text style={styles.createButtonText}>
                  Publicar
                </Text>
              </Pressable>

              <Pressable
                style={styles.secondaryButton}
                onPress={() => router.push('/business')}
              >
                <Ionicons
                  name="business-outline"
                  size={18}
                  color={C.primary}
                />
                <Text style={styles.secondaryButtonText}>
                  Administrar negocio
                </Text>
              </Pressable>
            </View>

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  Explorá el Mercado
                </Text>

                <Text style={styles.sectionSubtitle}>
                  Encontrá propuestas locales.
                </Text>
              </View>
            </View>

            <View style={styles.filters}>
              {FILTERS.map((item) => {
                const active = filter === item.value;

                return (
                  <Pressable
                    key={item.value}
                    onPress={() => setFilter(item.value)}
                    style={[
                      styles.filterChip,
                      active && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        active && styles.filterTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.resultsHeader}>
              <View>
                <Text style={styles.resultsTitle}>
                  {hasSearch
                    ? 'Resultados de búsqueda'
                    : 'Publicaciones recientes'}
                </Text>

                {hasSearch && (
                  <Text style={styles.searchSummary} numberOfLines={1}>
                    Búsqueda: {appliedSearch}
                  </Text>
                )}
              </View>

              {!loading && !error && (
                <Text style={styles.resultsCount}>
                  {visiblePosts.length}{' '}
                  {visiblePosts.length === 1
                    ? 'resultado'
                    : 'resultados'}
                </Text>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator
                size="large"
                color={C.primary}
              />

              <Text style={styles.stateText}>
                Cargando Mercado...
              </Text>
            </View>
          ) : (
            <View style={styles.stateContainer}>
              <Ionicons
                name={
                  error
                    ? 'cloud-offline-outline'
                    : hasSearch
                      ? 'search-outline'
                      : 'storefront-outline'
                }
                size={42}
                color={C.secondary}
              />

              <Text style={styles.emptyTitle}>
                {error
                  ? 'No se pudo cargar'
                  : hasSearch
                    ? 'No encontramos resultados'
                    : 'Todavía no hay publicaciones'}
              </Text>

              <Text style={styles.stateText}>
                {error ||
                  (hasSearch
                    ? 'Probá con otro nombre, producto, comercio o rubro.'
                    : 'Cuando los comercios publiquen productos y novedades, aparecerán acá.')}
              </Text>

              {error ? (
                <Pressable
                  style={styles.retryButton}
                  onPress={() => loadPosts()}
                >
                  <Text style={styles.retryText}>
                    Reintentar
                  </Text>
                </Pressable>
              ) : hasSearch ? (
                <Pressable
                  style={styles.retryButton}
                  onPress={clearSearch}
                >
                  <Text style={styles.retryText}>
                    Limpiar búsqueda
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  style={styles.retryButton}
                  onPress={() => router.push('/business')}
                >
                  <Text style={styles.retryText}>
                    Crear mi comercio
                  </Text>
                </Pressable>
              )}
            </View>
          )
        }
        ListFooterComponent={<View style={{ height: 35 }} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  manageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },
  manageButtonText: {
    color: C.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  hero: {
    marginBottom: 20,
  },
  eyebrow: {
    color: C.turquoise,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  title: {
    color: C.navy,
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  subtitle: {
    color: C.secondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  searchBox: {
    height: 55,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.large,
    marginBottom: 13,
  },
  searchInput: {
    flex: 1,
    color: C.navy,
    fontSize: 13,
    paddingVertical: 0,
  },
  searchButton: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 29,
  },
  createButton: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: C.primary,
    borderRadius: 13,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  secondaryButton: {
    flex: 1.35,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    paddingHorizontal: 7,
  },
  secondaryButtonText: {
    color: C.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  sectionHeader: {
    marginBottom: 15,
  },
  sectionTitle: {
    color: C.navy,
    fontSize: 20,
    fontWeight: '900',
  },
  sectionSubtitle: {
    color: C.secondary,
    fontSize: 12,
    marginTop: 4,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 22,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: Radius.full,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  filterText: {
    color: C.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
    gap: 10,
  },
  resultsTitle: {
    color: C.navy,
    fontSize: 15,
    fontWeight: '900',
  },
  searchSummary: {
    color: C.secondary,
    fontSize: 10,
    marginTop: 4,
  },
  resultsCount: {
    color: C.secondary,
    fontSize: 10,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    gap: 11,
  },
  postCard: {
    width: '48.3%',
    backgroundColor: C.white,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    marginBottom: 13,
  },
  postImageContainer: {
    height: 142,
    backgroundColor: '#E8EFFD',
    position: 'relative',
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8EFFD',
  },
  typeBadge: {
    position: 'absolute',
    top: 9,
    left: 9,
    backgroundColor: C.white,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  typeBadgeText: {
    color: C.primary,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  mediaCount: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(20,43,74,0.78)',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  mediaCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  postInfo: {
    padding: 11,
  },
  businessName: {
    color: C.secondary,
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 5,
  },
  postTitle: {
    color: C.navy,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
    minHeight: 36,
  },
  postPrice: {
    color: C.primary,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 9,
  },
  postFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  locationRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  locationText: {
    flex: 1,
    color: C.secondary,
    fontSize: 9,
  },
  pressed: {
    opacity: 0.78,
  },
  stateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 45,
  },
  stateText: {
    color: C.secondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 10,
  },
  emptyTitle: {
    color: C.navy,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 13,
  },
  retryButton: {
    backgroundColor: C.primary,
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 11,
    marginTop: 16,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});