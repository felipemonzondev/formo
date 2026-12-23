
import { useCallback, useMemo, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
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

import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import { getServices } from '@/data/service-store';
import { getBusinesses, getMarketPosts } from '@/data/market-store';
import { getEvents } from '@/data/events-store';

const COLORS = {
  primary: Brand.primary,
  dark: Brand.navy,
  background: Brand.background,
  white: Brand.white,
  secondary: Colors.light.textSecondary,
  border: Colors.light.border,
};

type ServiceItem = Awaited<ReturnType<typeof getServices>>[number];
type BusinessItem = Awaited<ReturnType<typeof getBusinesses>>[number];
type MarketPostItem = Awaited<ReturnType<typeof getMarketPosts>>[number];
type EventItem = Awaited<ReturnType<typeof getEvents>>[number];

type SearchFilter =
  | 'Todo'
  | 'Servicios'
  | 'Comercios'
  | 'Mercado'
  | 'Eventos';

const FILTERS: SearchFilter[] = [
  'Todo',
  'Servicios',
  'Comercios',
  'Mercado',
  'Eventos',
];

function normalize(value: unknown) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function formatEventDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Fecha a confirmar';

  return date.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function GlobalSearchScreen() {
  const params = useLocalSearchParams<{ query?: string }>();
  const [search, setSearch] = useState(
    typeof params.query === 'string' ? params.query : '',
  );
  const [filter, setFilter] = useState<SearchFilter>('Todo');

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [marketPosts, setMarketPosts] = useState<MarketPostItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadData = async () => {
        setLoading(true);
        setLoadError(false);

        const results = await Promise.allSettled([
          getServices(),
          getBusinesses(),
          getMarketPosts(),
          getEvents(),
        ]);

        if (!active) return;

        let failed = false;

        if (results[0].status === 'fulfilled') {
          setServices(results[0].value);
        } else {
          failed = true;
        }

        if (results[1].status === 'fulfilled') {
          setBusinesses(results[1].value);
        } else {
          failed = true;
        }

        if (results[2].status === 'fulfilled') {
          setMarketPosts(results[2].value);
        } else {
          failed = true;
        }

        if (results[3].status === 'fulfilled') {
          setEvents(results[3].value);
        } else {
          failed = true;
        }

        setLoadError(failed);
        setLoading(false);
      };

      void loadData();

      return () => {
        active = false;
      };
    }, []),
  );

  const query = normalize(search);

  const filteredServices = useMemo(
    () =>
      services.filter((item) => {
        const content = normalize(
          [
            item.name,
            item.profession,
            item.category,
            item.location,
            item.description,
          ].join(' '),
        );

        return !query || content.includes(query);
      }),
    [services, query],
  );

  const filteredBusinesses = useMemo(
    () =>
      businesses.filter((item) => {
        const content = normalize(
          [
            item.name,
            item.description,
            item.category,
            item.address,
            item.city,
          ].join(' '),
        );

        return !query || content.includes(query);
      }),
    [businesses, query],
  );

  const filteredMarketPosts = useMemo(
    () =>
      marketPosts.filter((item) => {
        const content = normalize(
          [
            item.title,
            item.description,
            item.post_type,
            item.business?.name,
            item.business?.category,
            item.business?.city,
          ].join(' '),
        );

        return !query || content.includes(query);
      }),
    [marketPosts, query],
  );

  const filteredEvents = useMemo(
    () =>
      events.filter((item) => {
        const content = normalize(
          [
            item.title,
            item.description,
            item.category,
            item.locationName,
            item.address,
            item.city,
            item.organizerName,
          ].join(' '),
        );

        return !query || content.includes(query);
      }),
    [events, query],
  );

  const totalResults =
    filteredServices.length +
    filteredBusinesses.length +
    filteredMarketPosts.length +
    filteredEvents.length;

  const showServices = filter === 'Todo' || filter === 'Servicios';
  const showBusinesses = filter === 'Todo' || filter === 'Comercios';
  const showMarket = filter === 'Todo' || filter === 'Mercado';
  const showEvents = filter === 'Todo' || filter === 'Eventos';

  const openService = (id: string) => {
    router.push({
      pathname: '/service/[id]',
      params: { id },
    } as never);
  };

  const openBusiness = (id: string) => {
    router.push({
      pathname: '/business/profile/[id]',
      params: { id },
    } as never);
  };

  const openMarketPost = (id: string) => {
    router.push({
      pathname: '/market/[id]',
      params: { id },
    } as never);
  };

  const openEvent = (id: string) => {
    router.push({
      pathname: '/events/[id]',
      params: { id },
    } as never);
  };

  const renderSectionHeader = (
    title: string,
    count: number,
    icon: React.ComponentProps<typeof Ionicons>['name'],
  ) => (
    <View style={styles.resultSectionHeader}>
      <View style={styles.resultSectionTitle}>
        <Ionicons name={icon} size={19} color={COLORS.primary} />
        <Text style={styles.resultSectionText}>{title}</Text>
      </View>
      <Text style={styles.resultCount}>{count}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityLabel="Volver"
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color={COLORS.dark}
          />
        </Pressable>

        <Text style={styles.headerTitle}>Buscar en FORMO</Text>

        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.searchContainer}>
        <Ionicons
          name="search-outline"
          size={21}
          color={COLORS.secondary}
        />

        <TextInput
          style={styles.searchInput}
          placeholder="¿Qué estás buscando?"
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
          autoFocus
        />

        {search.length > 0 ? (
          <Pressable
            onPress={() => setSearch('')}
            accessibilityLabel="Limpiar búsqueda"
          >
            <Ionicons
              name="close-circle"
              size={20}
              color={COLORS.secondary}
            />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {FILTERS.map((item) => {
          const selected = filter === item;

          return (
            <Pressable
              key={item}
              style={[
                styles.filterChip,
                selected && styles.filterChipSelected,
              ]}
              onPress={() => setFilter(item)}
            >
              <Text
                style={[
                  styles.filterText,
                  selected && styles.filterTextSelected,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        style={styles.resultsScroll}
        contentContainerStyle={styles.resultsContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>
              Buscando propuestas en FORMO...
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.summary}>
              {query
                ? `${totalResults} resultados encontrados`
                : `${totalResults} propuestas disponibles`}
            </Text>

            {loadError ? (
              <View style={styles.warningBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={19}
                  color="#A66A12"
                />
                <Text style={styles.warningText}>
                  Algunos contenidos no pudieron cargarse. Los demás
                  resultados siguen disponibles.
                </Text>
              </View>
            ) : null}

            {showServices && filteredServices.length > 0 ? (
              <View style={styles.resultSection}>
                {renderSectionHeader(
                  'Servicios',
                  filteredServices.length,
                  'briefcase-outline',
                )}

                {filteredServices.map((item) => (
                  <Pressable
                    key={item.id}
                    style={({ pressed }) => [
                      styles.resultCard,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => openService(item.id)}
                  >
                    <View style={styles.serviceIcon}>
                      {item.avatarUrl ? (
                        <Image
                          source={{ uri: item.avatarUrl }}
                          style={styles.serviceAvatarImage}
                          contentFit="cover"
                          transition={150}
                        />
                      ) : (
                        <Ionicons
                          name="briefcase-outline"
                          size={23}
                          color={COLORS.primary}
                        />
                      )}
                    </View>

                    <View style={styles.resultContent}>
                      <Text style={styles.resultTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.resultDescription} numberOfLines={2}>
                        {item.profession}
                        {item.category ? ` · ${item.category}` : ''}
                      </Text>
                      <Text style={styles.resultMeta} numberOfLines={1}>
                        {item.location || 'Formosa'}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={19}
                      color={COLORS.secondary}
                    />
                  </Pressable>
                ))}
              </View>
            ) : null}

            {showBusinesses && filteredBusinesses.length > 0 ? (
              <View style={styles.resultSection}>
                {renderSectionHeader(
                  'Comercios',
                  filteredBusinesses.length,
                  'storefront-outline',
                )}

                {filteredBusinesses.map((item) => (
                  <Pressable
                    key={item.id}
                    style={({ pressed }) => [
                      styles.resultCard,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => openBusiness(item.id)}
                  >
                    <View style={styles.businessIcon}>
                      <Ionicons
                        name="storefront-outline"
                        size={23}
                        color={COLORS.primary}
                      />
                    </View>

                    <View style={styles.resultContent}>
                      <Text style={styles.resultTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.resultDescription} numberOfLines={2}>
                        {item.description || item.category || 'Comercio local'}
                      </Text>
                      <Text style={styles.resultMeta} numberOfLines={1}>
                        {item.city || item.address || 'Formosa'}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={19}
                      color={COLORS.secondary}
                    />
                  </Pressable>
                ))}
              </View>
            ) : null}

            {showMarket && filteredMarketPosts.length > 0 ? (
              <View style={styles.resultSection}>
                {renderSectionHeader(
                  'Mercado',
                  filteredMarketPosts.length,
                  'pricetag-outline',
                )}

                {filteredMarketPosts.map((item) => (
                  <Pressable
                    key={item.id}
                    style={({ pressed }) => [
                      styles.resultCard,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => openMarketPost(item.id)}
                  >
                    <View style={styles.marketIcon}>
                      <Ionicons
                        name={
                          item.post_type === 'promotion'
                            ? 'pricetag-outline'
                            : item.post_type === 'news'
                              ? 'newspaper-outline'
                              : 'cube-outline'
                        }
                        size={23}
                        color={COLORS.primary}
                      />
                    </View>

                    <View style={styles.resultContent}>
                      <Text style={styles.resultTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.resultDescription} numberOfLines={2}>
                        {item.description || 'Publicación del Mercado'}
                      </Text>
                      <Text style={styles.resultMeta} numberOfLines={1}>
                        {item.business?.name || 'Comercio local'}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={19}
                      color={COLORS.secondary}
                    />
                  </Pressable>
                ))}
              </View>
            ) : null}

            {showEvents && filteredEvents.length > 0 ? (
              <View style={styles.resultSection}>
                {renderSectionHeader(
                  'Eventos',
                  filteredEvents.length,
                  'calendar-outline',
                )}

                {filteredEvents.map((item) => (
                  <Pressable
                    key={item.id}
                    style={({ pressed }) => [
                      styles.resultCard,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => openEvent(item.id)}
                  >
                    <View style={styles.eventIcon}>
                      <Ionicons
                        name="calendar-outline"
                        size={23}
                        color={COLORS.primary}
                      />
                    </View>

                    <View style={styles.resultContent}>
                      <Text style={styles.resultTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.resultDescription} numberOfLines={2}>
                        {item.description || item.category}
                      </Text>
                      <Text style={styles.resultMeta} numberOfLines={1}>
                        {formatEventDate(item.startsAt)}
                        {' · '}
                        {item.locationName || item.city}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={19}
                      color={COLORS.secondary}
                    />
                  </Pressable>
                ))}
              </View>
            ) : null}

            {totalResults === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="search-outline"
                    size={32}
                    color={COLORS.primary}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  No encontramos resultados
                </Text>

                <Text style={styles.emptyDescription}>
                  {query
                    ? 'Probá con otras palabras o seleccioná otra categoría.'
                    : 'Todavía no hay contenidos disponibles en esta categoría.'}
                </Text>

                {filter !== 'Todo' ? (
                  <Pressable
                    style={styles.clearFilterButton}
                    onPress={() => setFilter('Todo')}
                  >
                    <Text style={styles.clearFilterText}>
                      Ver todas las categorías
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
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
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: 17,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.dark,
  },
  headerSpacer: {
    width: 42,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    paddingHorizontal: 14,
    height: 56,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginHorizontal: Spacing.four,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.dark,
    paddingVertical: 0,
  },
  filters: {
    paddingHorizontal: Spacing.four,
    paddingVertical: 17,
    gap: 9,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  filterTextSelected: {
    color: COLORS.white,
  },
  resultsScroll: {
    flex: 1,
  },
  resultsContent: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 45,
  },
  summary: {
    color: COLORS.secondary,
    fontSize: 12,
    marginBottom: 17,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 65,
    gap: 13,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.secondary,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5E5',
    borderRadius: Radius.medium,
    padding: 12,
    marginBottom: 17,
    gap: 9,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#855B20',
  },
  resultSection: {
    marginBottom: 26,
  },
  resultSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  resultSectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  resultSectionText: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.dark,
  },
  resultCount: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    marginBottom: 9,
    gap: 12,
  },
  serviceIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#E8EFFD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  serviceAvatarImage: {
    width: '100%',
    height: '100%',
  },
  businessIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#E5F6F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  marketIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#FFF1E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#F0EDFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultContent: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.dark,
    marginBottom: 4,
  },
  resultDescription: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 17,
  },
  resultMeta: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 5,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 45,
  },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: '#E8EFFD',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.dark,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 8,
  },
  clearFilterButton: {
    marginTop: 18,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: Radius.medium,
  },
  clearFilterText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.78,
  },
});
