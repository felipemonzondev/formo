
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import FormoLogo from '@/components/formo-logo';
import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import type { Service } from '@/data/services';
import { getServices } from '@/data/service-store';

const COLORS = {
  primary: Brand.primary,
  dark: Brand.navy,
  background: Brand.background,
  white: Brand.white,
  secondary: Colors.light.textSecondary,
  border: Colors.light.border,
  accent: '#E8EFFD',
  turquoise: Brand.turquoise,
  success: Colors.light.success,
};

const categories = [
  { id: 'Todos', icon: 'apps-outline' },
  { id: 'Hogar', icon: 'home-outline' },
  { id: 'Construcción', icon: 'hammer-outline' },
  { id: 'Gastronomía', icon: 'restaurant-outline' },
  { id: 'Belleza', icon: 'cut-outline' },
  { id: 'Tecnología', icon: 'laptop-outline' },
  { id: 'Transporte', icon: 'car-outline' },
  { id: 'Educación', icon: 'book-outline' },
  { id: 'Otros', icon: 'grid-outline' },
] as const;

const categoryAliases: Record<string, string> = {
  limpieza: 'Hogar',
  oficios: 'Construcción',
  belleza: 'Belleza',
  clases: 'Educación',
  salud: 'Otros',
  cuidado: 'Otros',
};

export default function ExploreScreen() {
  const params = useLocalSearchParams<{
    category?: string;
    search?: string;
  }>();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [allServices, setAllServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const searchParam = params.search?.trim();
    const categoryParam = params.category?.trim();

    if (searchParam) {
      setSearch(searchParam);
      setSelectedCategory('Todos');
      return;
    }

    if (categoryParam) {
      const normalized = categoryParam.toLowerCase();

      const matchingCategory = categories.find(
        (category) => category.id.toLowerCase() === normalized,
      );

      if (matchingCategory) {
        setSelectedCategory(matchingCategory.id);
        setSearch('');
        return;
      }

      const mappedCategory = categoryAliases[normalized];

      if (mappedCategory) {
        setSelectedCategory(mappedCategory);
        setSearch('');
        return;
      }

      setSelectedCategory('Todos');
      setSearch(categoryParam);
      return;
    }

    setSelectedCategory('Todos');
    setSearch('');
  }, [params.category, params.search]);

  const loadServices = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(false);

      const result = await getServices();

      setAllServices(result);
    } catch (error) {
      console.error('Error al cargar servicios:', error);
      setAllServices([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadServices();
    }, [loadServices]),
  );

  const filteredServices = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return allServices.filter((service) => {
      const matchesCategory =
        selectedCategory === 'Todos' ||
        service.category === selectedCategory;

      const matchesSearch =
        !searchText ||
        service.name.toLowerCase().includes(searchText) ||
        service.profession.toLowerCase().includes(searchText) ||
        service.category.toLowerCase().includes(searchText) ||
        service.location.toLowerCase().includes(searchText) ||
        service.description.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [allServices, search, selectedCategory]);

  const featuredServices = filteredServices.filter(
    (service) => service.featured,
  );

  const openService = (id: string) => {
    router.push({
      pathname: '/service/[id]',
      params: { id },
    });
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('Todos');
  };

  const selectCategory = (category: string) => {
    setSelectedCategory(category);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={filteredServices}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <View>
                <FormoLogo size={39} />
                <Text style={styles.subtitle}>
                  Descubrí talentos de tu ciudad.
                </Text>
              </View>

              <View style={styles.locationBadge}>
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.locationText}>Formosa</Text>
              </View>
            </View>

            <View style={styles.searchContainer}>
              <Ionicons
                name="search-outline"
                size={21}
                color={COLORS.secondary}
              />

              <TextInput
                style={styles.searchInput}
                placeholder="¿Qué servicio necesitás?"
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
                returnKeyType="search"
              />

              {search.length > 0 && (
                <Pressable
                  accessibilityLabel="Borrar búsqueda"
                  onPress={() => setSearch('')}
                >
                  <Ionicons
                    name="close-circle"
                    size={20}
                    color={COLORS.secondary}
                  />
                </Pressable>
              )}
            </View>

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Categorías</Text>
                <Text style={styles.sectionHint}>
                  Encontrá lo que necesitás.
                </Text>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categories}
            >
              {categories.map((category) => {
                const selected = selectedCategory === category.id;

                return (
                  <Pressable
                    key={category.id}
                    onPress={() => selectCategory(category.id)}
                    style={[
                      styles.categoryItem,
                      selected && styles.categorySelected,
                    ]}
                  >
                    <Ionicons
                      name={category.icon}
                      size={21}
                      color={
                        selected ? COLORS.white : COLORS.primary
                      }
                    />

                    <Text
                      style={[
                        styles.categoryText,
                        selected && styles.categoryTextSelected,
                      ]}
                    >
                      {category.id}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {selectedCategory === 'Todos' && search.length === 0 && (
              <View style={styles.banner}>
                <View style={styles.bannerContent}>
                  <Text style={styles.bannerLabel}>
                    EL TALENTO ES LOCAL
                  </Text>

                  <Text style={styles.bannerTitle}>
                    Conectá con lo mejor de Formosa.
                  </Text>

                  <Text style={styles.bannerDescription}>
                    Encontrá personas que ofrecen servicios en tu ciudad.
                  </Text>
                </View>

                <View style={styles.bannerIcon}>
                  <Ionicons
                    name="people-outline"
                    size={34}
                    color={COLORS.turquoise}
                  />
                </View>
              </View>
            )}

            {featuredServices.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={styles.sectionTitle}>Destacados</Text>
                    <Text style={styles.sectionHint}>
                      Publicaciones recomendadas.
                    </Text>
                  </View>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.featuredList}
                >
                  {featuredServices.map((service) => (
                    <Pressable
                      key={service.id}
                      style={styles.featuredCard}
                      onPress={() => openService(service.id)}
                    >
                      <View style={styles.featuredTop}>
                        {service.avatarUrl ? (
                          <Image
                            source={{ uri: service.avatarUrl }}
                            style={styles.avatar}
                            contentFit="cover"
                          />
                        ) : (
                          <View style={styles.avatar}>
                            <Text style={styles.avatarEmoji}>
                              {service.emoji}
                            </Text>
                          </View>
                        )}

                        <View style={styles.featuredBadge}>
                          <Ionicons
                            name="star"
                            size={10}
                            color="#A87518"
                          />
                          <Text style={styles.featuredBadgeText}>
                            DESTACADO
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.featuredProfession}>
                        {service.profession}
                      </Text>

                      <Text style={styles.featuredName}>
                        {service.name}
                      </Text>

                      <View style={styles.featuredLocationRow}>
                        <Ionicons
                          name="location-outline"
                          size={13}
                          color={COLORS.secondary}
                        />
                        <Text style={styles.featuredLocation}>
                          {service.location}
                        </Text>
                      </View>

                      <Text style={styles.featuredPrice}>
                        {service.price}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            )}

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  {search || selectedCategory !== 'Todos'
                    ? 'Resultados'
                    : 'Servicios disponibles'}
                </Text>
                <Text style={styles.sectionHint}>
                  {filteredServices.length}{' '}
                  {filteredServices.length === 1
                    ? 'servicio encontrado'
                    : 'servicios encontrados'}
                </Text>
              </View>

              {(search.length > 0 || selectedCategory !== 'Todos') && (
                <Pressable onPress={clearFilters}>
                  <Text style={styles.clearFilters}>Limpiar filtros</Text>
                </Pressable>
              )}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [
              styles.serviceCard,
              pressed && styles.pressed,
            ]}
            onPress={() => openService(item.id)}
          >
            {item.avatarUrl ? (
              <Image
                source={{ uri: item.avatarUrl }}
                style={styles.serviceAvatar}
                contentFit="cover"
              />
            ) : (
              <View style={styles.serviceAvatar}>
                <Text style={styles.serviceEmoji}>
                  {item.emoji}
                </Text>
              </View>
            )}

            <View style={styles.serviceInfo}>
              <Text style={styles.serviceProfession}>
                {item.profession}
              </Text>

              <Text style={styles.serviceName}>{item.name}</Text>

              <View style={styles.serviceLocationRow}>
                <Ionicons
                  name="location-outline"
                  size={13}
                  color={COLORS.secondary}
                />
                <Text style={styles.serviceLocation}>
                  {item.location}
                </Text>
              </View>

              <Text style={styles.servicePrice}>{item.price}</Text>
            </View>

            <View style={styles.serviceRight}>
              {item.rating === 'Nuevo' ? (
                <View style={styles.newBadge}>
                  <Text style={styles.newBadgeText}>NUEVO</Text>
                </View>
              ) : (
                <View style={styles.rating}>
                  <Ionicons
                    name="star"
                    size={11}
                    color="#B77B16"
                  />
                  <Text style={styles.ratingText}>
                    {item.rating}
                  </Text>
                </View>
              )}

              <Ionicons
                name="chevron-forward"
                size={19}
                color={COLORS.secondary}
              />
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            {loading ? (
              <ActivityIndicator
                size="large"
                color={COLORS.primary}
              />
            ) : loadError ? (
              <>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="cloud-offline-outline"
                    size={31}
                    color={COLORS.primary}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  No pudimos cargar los servicios
                </Text>

                <Text style={styles.emptyDescription}>
                  Verificá tu conexión e intentá nuevamente.
                </Text>

                <Pressable
                  onPress={loadServices}
                  style={styles.resetButton}
                >
                  <Text style={styles.resetButtonText}>
                    Reintentar
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="search-outline"
                    size={31}
                    color={COLORS.primary}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  No encontramos resultados
                </Text>

                <Text style={styles.emptyDescription}>
                  Probá con otra búsqueda o categoría.
                </Text>

                <Pressable
                  onPress={clearFilters}
                  style={styles.resetButton}
                >
                  <Text style={styles.resetButtonText}>
                    Limpiar filtros
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 23,
  },
  subtitle: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 5,
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 5,
  },
  locationText: {
    fontWeight: '700',
    color: COLORS.dark,
    fontSize: 11,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    paddingHorizontal: 15,
    height: 58,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.dark,
    paddingVertical: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 29,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.dark,
    letterSpacing: -0.3,
  },
  sectionHint: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 4,
  },
  categories: {
    gap: 9,
    paddingBottom: 3,
  },
  categoryItem: {
    minWidth: 82,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: Radius.medium,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 7,
  },
  categorySelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.dark,
  },
  categoryTextSelected: {
    color: COLORS.white,
  },
  banner: {
    backgroundColor: COLORS.dark,
    borderRadius: Radius.large,
    marginTop: 26,
    padding: 19,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  bannerContent: {
    flex: 1,
  },
  bannerLabel: {
    color: COLORS.turquoise,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
    marginBottom: 9,
  },
  bannerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 26,
  },
  bannerDescription: {
    color: '#CBD7E7',
    fontSize: 11,
    marginTop: 8,
    lineHeight: 17,
  },
  bannerIcon: {
    width: 57,
    height: 57,
    borderRadius: 18,
    backgroundColor: '#24456A',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  featuredList: {
    gap: 12,
    paddingBottom: 3,
  },
  featuredCard: {
    width: 215,
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  featuredTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  avatar: {
    width: 46,
    height: 46,
    backgroundColor: COLORS.accent,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarEmoji: {
    fontSize: 24,
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF5DF',
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 7,
  },
  featuredBadgeText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#A87518',
  },
  featuredProfession: {
    color: COLORS.dark,
    fontSize: 13,
    fontWeight: '800',
  },
  featuredName: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 5,
  },
  featuredLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 10,
  },
  featuredLocation: {
    color: COLORS.secondary,
    fontSize: 10,
    flex: 1,
  },
  featuredPrice: {
    color: COLORS.success,
    fontWeight: '800',
    fontSize: 11,
    marginTop: 9,
  },
  clearFilters: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    padding: 14,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  serviceAvatar: {
    width: 53,
    height: 53,
    backgroundColor: COLORS.accent,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  serviceEmoji: {
    fontSize: 25,
  },
  serviceInfo: {
    flex: 1,
    marginLeft: 12,
  },
  serviceProfession: {
    color: COLORS.dark,
    fontWeight: '800',
    fontSize: 13,
  },
  serviceName: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 4,
  },
  serviceLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 5,
  },
  serviceLocation: {
    color: COLORS.secondary,
    fontSize: 10,
  },
  servicePrice: {
    color: COLORS.success,
    fontWeight: '800',
    fontSize: 11,
    marginTop: 6,
  },
  serviceRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    paddingVertical: 2,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF5DF',
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 7,
  },
  ratingText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#A87518',
  },
  newBadge: {
    backgroundColor: '#E5F6F3',
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 7,
  },
  newBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#168477',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 45,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.dark,
    marginTop: 15,
    textAlign: 'center',
  },
  emptyDescription: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 7,
    textAlign: 'center',
  },
  resetButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radius.medium,
    marginTop: 18,
  },
  resetButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.78,
  },
});
