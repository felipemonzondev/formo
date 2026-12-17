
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

import type { Service } from '@/data/services';
import { getServices } from '@/data/service-store';

const COLORS = {
  primary: '#6654D9',
  background: '#F7F7FC',
  white: '#FFFFFF',
  text: '#202033',
  muted: '#85859A',
  border: '#ECECF3',
  accent: '#F0EDFF',
  green: '#229B68',
};

const categories = [
  { id: 'Todos', icon: '✦' },
  { id: 'Hogar', icon: '🏠' },
  { id: 'Construcción', icon: '🧱' },
  { id: 'Gastronomía', icon: '🍔' },
  { id: 'Belleza', icon: '✂️' },
  { id: 'Tecnología', icon: '💻' },
  { id: 'Transporte', icon: '🚗' },
  { id: 'Educación', icon: '📚' },
  { id: 'Otros', icon: '✦' },
];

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
  }>();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [allServices, setAllServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const value = params.category?.trim();

    if (!value) return;

    const normalized = value.toLowerCase();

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
    setSearch(value);
  }, [params.category]);

  const loadServices = useCallback(async () => {
    try {
      setLoading(true);
      const result = await getServices();
      setAllServices(result);
    } catch {
      setAllServices([]);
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
    return allServices.filter((service) => {
      const matchesCategory =
        selectedCategory === 'Todos' ||
        service.category === selectedCategory;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        service.name.toLowerCase().includes(searchText) ||
        service.profession.toLowerCase().includes(searchText) ||
        service.category.toLowerCase().includes(searchText) ||
        service.location.toLowerCase().includes(searchText);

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={filteredServices}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <View>
                <Text style={styles.logo}>
                  FORMO<Text style={styles.logoDot}>.</Text>
                </Text>
                <Text style={styles.subtitle}>
                  Descubrí lo que tu ciudad ofrece
                </Text>
              </View>

              <View style={styles.locationBadge}>
                <Text style={styles.locationIcon}>⌖</Text>
                <Text style={styles.locationText}>Formosa</Text>
              </View>
            </View>

            <View style={styles.searchContainer}>
              <Text style={styles.searchIcon}>⌕</Text>

              <TextInput
                style={styles.searchInput}
                placeholder="¿Qué servicio necesitás?"
                placeholderTextColor={COLORS.muted}
                value={search}
                onChangeText={setSearch}
                returnKeyType="search"
              />

              {search.length > 0 && (
                <Pressable onPress={() => setSearch('')}>
                  <Text style={styles.clearSearch}>✕</Text>
                </Pressable>
              )}
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Categorías</Text>
              <Text style={styles.sectionHint}>Explorá servicios</Text>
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
                    onPress={() => setSelectedCategory(category.id)}
                    style={[
                      styles.categoryItem,
                      selected && styles.categorySelected,
                    ]}
                  >
                    <Text style={styles.categoryIcon}>
                      {category.icon}
                    </Text>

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
                    Todo lo que buscás, está en Formosa.
                  </Text>

                  <Text style={styles.bannerDescription}>
                    Conectá con personas y negocios de tu ciudad.
                  </Text>
                </View>

                <Text style={styles.bannerEmoji}>🌎</Text>
              </View>
            )}

            {featuredServices.length > 0 && (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Destacados</Text>
                <Text style={styles.sectionHint}>
                  Servicios recomendados
                </Text>
              </View>
            )}

            {featuredServices.length > 0 && (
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
                      <View style={styles.avatar}>
                        <Text style={styles.avatarEmoji}>
                          {service.emoji}
                        </Text>
                      </View>

                      <View style={styles.rating}>
                        <Text style={styles.ratingText}>
                          ★ {service.rating}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.featuredProfession}>
                      {service.profession}
                    </Text>

                    <Text style={styles.featuredName}>
                      {service.name}
                    </Text>

                    <Text style={styles.featuredLocation}>
                      ⌖ {service.location}
                    </Text>

                    <View style={styles.featuredBadge}>
                      <Text style={styles.featuredBadgeText}>
                        DESTACADO
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {search || selectedCategory !== 'Todos'
                  ? 'Resultados'
                  : 'Servicios disponibles'}
              </Text>

              <Text style={styles.sectionHint}>
                {filteredServices.length} encontrados
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.serviceCard}
            onPress={() => openService(item.id)}
          >
            <View style={styles.serviceAvatar}>
              <Text style={styles.serviceEmoji}>{item.emoji}</Text>
            </View>

            <View style={styles.serviceInfo}>
              <Text style={styles.serviceProfession}>
                {item.profession}
              </Text>

              <Text style={styles.serviceName}>{item.name}</Text>

              <Text style={styles.serviceLocation}>
                ⌖ {item.location}
              </Text>

              <Text style={styles.servicePrice}>{item.price}</Text>
            </View>

            <View style={styles.serviceRight}>
              <Text style={styles.serviceRating}>
                ★ {item.rating}
              </Text>

              <Text style={styles.serviceArrow}>›</Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            {loading ? (
              <ActivityIndicator size="large" color={COLORS.primary} />
            ) : (
              <>
                <Text style={styles.emptyEmoji}>🔎</Text>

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
    paddingHorizontal: 20,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 22,
  },
  logo: {
    fontSize: 29,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -1.5,
  },
  logoDot: {
    color: COLORS.primary,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 3,
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
  },
  locationIcon: {
    color: COLORS.primary,
    fontSize: 17,
    marginRight: 5,
  },
  locationText: {
    fontWeight: '700',
    color: COLORS.text,
    fontSize: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 15,
    paddingHorizontal: 15,
    height: 54,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchIcon: {
    fontSize: 27,
    color: COLORS.primary,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  clearSearch: {
    color: COLORS.muted,
    fontSize: 17,
    padding: 5,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 27,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionHint: {
    fontSize: 11,
    color: COLORS.muted,
  },
  categories: {
    gap: 10,
    paddingBottom: 4,
  },
  categoryItem: {
    minWidth: 76,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: 15,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categorySelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.primary,
  },
  categoryIcon: {
    fontSize: 23,
    marginBottom: 7,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.muted,
  },
  categoryTextSelected: {
    color: COLORS.primary,
  },
  banner: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    marginTop: 25,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  bannerContent: {
    flex: 1,
  },
  bannerLabel: {
    color: '#DCD6FF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 9,
  },
  bannerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 26,
  },
  bannerDescription: {
    color: '#E5E1FF',
    fontSize: 11,
    marginTop: 8,
    lineHeight: 17,
  },
  bannerEmoji: {
    fontSize: 43,
    marginLeft: 8,
  },
  featuredList: {
    gap: 12,
    paddingBottom: 4,
  },
  featuredCard: {
    width: 205,
    backgroundColor: COLORS.white,
    borderRadius: 17,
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
    width: 47,
    height: 47,
    backgroundColor: COLORS.accent,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 24,
  },
  rating: {
    backgroundColor: '#FFF7E7',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B77B16',
  },
  featuredProfession: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  featuredName: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  featuredLocation: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 10,
  },
  featuredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.accent,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    marginTop: 12,
  },
  featuredBadgeText: {
    color: COLORS.primary,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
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
  },
  serviceEmoji: {
    fontSize: 25,
  },
  serviceInfo: {
    flex: 1,
    marginLeft: 12,
  },
  serviceProfession: {
    color: COLORS.text,
    fontWeight: '800',
    fontSize: 12,
  },
  serviceName: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  serviceLocation: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5,
  },
  servicePrice: {
    color: COLORS.green,
    fontWeight: '700',
    fontSize: 10,
    marginTop: 5,
  },
  serviceRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
  },
  serviceRating: {
    color: '#B77B16',
    fontSize: 11,
    fontWeight: '800',
  },
  serviceArrow: {
    fontSize: 25,
    color: COLORS.muted,
    marginTop: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 45,
  },
  emptyEmoji: {
    fontSize: 38,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 15,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 7,
  },
  resetButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 18,
  },
  resetButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
});
