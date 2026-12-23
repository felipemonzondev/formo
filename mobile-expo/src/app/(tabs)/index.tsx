
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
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

import FormoLogo from '@/components/formo-logo';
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
  turquoise: Brand.turquoise,
};

type ServiceItem = Awaited<ReturnType<typeof getServices>>[number];
type BusinessItem = Awaited<ReturnType<typeof getBusinesses>>[number];
type MarketPostItem = Awaited<ReturnType<typeof getMarketPosts>>[number];
type EventItem = Awaited<ReturnType<typeof getEvents>>[number];

const modules = [
  {
    id: 'Servicios',
    icon: 'briefcase-outline',
    description: 'Encontrá profesionales y trabajadores.',
    color: '#E8EFFD',
    available: true,
  },
  {
    id: 'Comercios',
    icon: 'storefront-outline',
    description: 'Descubrí negocios de Formosa.',
    color: '#E5F6F3',
    available: true,
  },
  {
    id: 'Eventos',
    icon: 'calendar-outline',
    description: 'Conocé actividades y eventos.',
    color: '#F0EDFF',
    available: true,
  },
  {
    id: 'Comunidad',
    icon: 'people-outline',
    description: 'Conectá con otras personas.',
    color: '#FFF1E6',
    available: false,
  },
] as const;

const serviceCategories = [
  { name: 'Limpieza', icon: 'sparkles-outline' },
  { name: 'Oficios', icon: 'hammer-outline' },
  { name: 'Belleza', icon: 'cut-outline' },
  { name: 'Clases', icon: 'book-outline' },
  { name: 'Salud', icon: 'heart-outline' },
  { name: 'Cuidado', icon: 'hand-left-outline' },
] as const;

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

function SectionHeader({
  title,
  subtitle,
  onSeeAll,
}: {
  title: string;
  subtitle: string;
  onSeeAll?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>

      {onSeeAll ? (
        <Pressable onPress={onSeeAll} hitSlop={8}>
          <Text style={styles.seeAll}>Ver todos</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function HomeScreen() {
  const [search, setSearch] = useState('');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [marketPosts, setMarketPosts] = useState<MarketPostItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadHome = async () => {
        setLoading(true);

        const results = await Promise.allSettled([
          getServices(),
          getBusinesses(),
          getMarketPosts(),
          getEvents(),
        ]);

        if (!active) return;

        if (results[0].status === 'fulfilled') {
          setServices(results[0].value.slice(0, 6));
        }

        if (results[1].status === 'fulfilled') {
          setBusinesses(results[1].value.slice(0, 6));
        }

        if (results[2].status === 'fulfilled') {
          setMarketPosts(results[2].value.slice(0, 5));
        }

        if (results[3].status === 'fulfilled') {
          setEvents(results[3].value.slice(0, 5));
        }

        setLoading(false);
      };

      void loadHome();

      return () => {
        active = false;
      };
    }, []),
  );

  const openSearch = () => {
    router.push({
      pathname: '/search',
      params: search.trim() ? { query: search.trim() } : {},
    } as never);
  };

  const openExplore = (category?: string) => {
    router.push({
      pathname: '/explore',
      params: category ? { category } : {},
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <FormoLogo size={43} />

          <Pressable
            style={styles.profileButton}
            accessibilityLabel="Mi perfil"
            onPress={() => router.push('/profile')}
          >
            <Ionicons
              name="person-outline"
              size={21}
              color={COLORS.dark}
            />
          </Pressable>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.heroBadgeText}>
              CONECTANDO FORMOSA
            </Text>
          </View>

          <Text style={styles.greeting}>
            ¿Qué estás buscando{'\n'}
            <Text style={styles.greetingHighlight}>hoy?</Text>
          </Text>

          <Text style={styles.welcomeDescription}>
            Encontrá servicios, descubrí comercios y conocé las
            actividades de nuestra ciudad.
          </Text>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons
            name="search-outline"
            size={21}
            color={COLORS.secondary}
          />

          <TextInput
            style={styles.searchInput}
            placeholder="Buscá servicios, comercios o eventos..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            onSubmitEditing={openSearch}
          />

          {search.length > 0 ? (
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
          ) : null}

          <Pressable
            style={styles.searchButton}
            onPress={openSearch}
            accessibilityLabel="Buscar en FORMO"
          >
            <Ionicons
              name="arrow-forward"
              size={19}
              color={COLORS.white}
            />
          </Pressable>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Explorá FORMO"
            subtitle="Todo lo que podés descubrir."
          />

          <View style={styles.moduleGrid}>
            {modules.map((module) => (
              <Pressable
                key={module.id}
                style={({ pressed }) => [
                  styles.moduleCard,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  if (module.id === 'Servicios') openExplore();
                  if (module.id === 'Comercios') {
                    router.push('/market' as never);
                  }
                  if (module.id === 'Eventos') {
                    router.push('/events' as never);
                  }
                }}
              >
                <View
                  style={[
                    styles.moduleIcon,
                    { backgroundColor: module.color },
                  ]}
                >
                  <Ionicons
                    name={module.icon}
                    size={24}
                    color={COLORS.primary}
                  />
                </View>

                <View style={styles.moduleTitleRow}>
                  <Text style={styles.moduleTitle}>{module.id}</Text>

                  {!module.available ? (
                    <View style={styles.comingSoonBadge}>
                      <Text style={styles.comingSoon}>
                        Próximamente
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.moduleDescription}>
                  {module.description}
                </Text>

                {module.available ? (
                  <View style={styles.moduleArrow}>
                    <Ionicons
                      name="arrow-forward"
                      size={15}
                      color={COLORS.primary}
                    />
                  </View>
                ) : null}
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Servicios para vos"
            subtitle="Encontrá lo que necesitás."
            onSeeAll={() => openExplore()}
          />

          <View style={styles.serviceGrid}>
            {serviceCategories.map((category) => (
              <Pressable
                key={category.name}
                style={({ pressed }) => [
                  styles.serviceItem,
                  pressed && styles.pressed,
                ]}
                onPress={() => openExplore(category.name)}
              >
                <View style={styles.serviceIcon}>
                  <Ionicons
                    name={category.icon}
                    size={23}
                    color={COLORS.primary}
                  />
                </View>

                <Text style={styles.serviceName}>
                  {category.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.publishBanner}>
          <View style={styles.publishDecoration} />

          <View style={styles.publishContent}>
            <View style={styles.publishBadge}>
              <Ionicons
                name="rocket-outline"
                size={13}
                color={COLORS.turquoise}
              />
              <Text style={styles.publishBadgeText}>
                CRECÉ CON FORMO
              </Text>
            </View>

            <Text style={styles.publishTitle}>
              Tu talento merece{'\n'}ser descubierto.
            </Text>

            <Text style={styles.publishDescription}>
              Publicá tu servicio y conectá con nuevos clientes.
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.publishButton,
                pressed && styles.pressed,
              ]}
              onPress={() => router.push('/publish')}
            >
              <Text style={styles.publishButtonText}>
                Publicar mi servicio
              </Text>
              <Ionicons
                name="arrow-forward"
                size={17}
                color={COLORS.dark}
              />
            </Pressable>
          </View>

          <View style={styles.publishIcon}>
            <Ionicons
              name="briefcase"
              size={32}
              color={COLORS.turquoise}
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Comercios de Formosa"
            subtitle="Conocé los negocios locales."
            onSeeAll={() => router.push('/market' as never)}
          />

          {loading && businesses.length === 0 ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : businesses.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {businesses.map((business) => (
                <Pressable
                  key={business.id}
                  style={({ pressed }) => [
                    styles.businessCard,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => openBusiness(business.id)}
                >
                  <View style={styles.businessIcon}>
                    <Ionicons
                      name="storefront-outline"
                      size={25}
                      color={COLORS.primary}
                    />
                  </View>

                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {business.name}
                  </Text>

                  <Text style={styles.cardDescription} numberOfLines={2}>
                    {business.category || 'Comercio local'}
                  </Text>

                  <Text style={styles.cardLocation} numberOfLines={1}>
                    {business.city || business.address || 'Formosa'}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>
              Todavía no hay comercios disponibles.
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Eventos y actividades"
            subtitle="Descubrí lo que sucede en tu ciudad."
            onSeeAll={() => router.push('/events' as never)}
          />

          {loading && events.length === 0 ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : events.length > 0 ? (
            <View style={styles.verticalList}>
              {events.map((event) => (
                <Pressable
                  key={event.id}
                  style={({ pressed }) => [
                    styles.eventCard,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => openEvent(event.id)}
                >
                  <View style={styles.eventIcon}>
                    <Ionicons
                      name="calendar-outline"
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.eventContent}>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {event.title}
                    </Text>

                    <Text
                      style={styles.cardDescription}
                      numberOfLines={1}
                    >
                      {event.category}
                    </Text>

                    <Text style={styles.cardLocation} numberOfLines={1}>
                      {formatEventDate(event.startsAt)}
                      {' · '}
                      {event.locationName || event.city}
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
          ) : (
            <Text style={styles.emptyText}>
              Todavía no hay eventos publicados.
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Novedades del Mercado"
            subtitle="Productos y propuestas de comercios."
            onSeeAll={() => router.push('/market' as never)}
          />

          {loading && marketPosts.length === 0 ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : marketPosts.length > 0 ? (
            <View style={styles.verticalList}>
              {marketPosts.map((post) => (
                <Pressable
                  key={post.id}
                  style={({ pressed }) => [
                    styles.eventCard,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => openMarketPost(post.id)}
                >
                  <View style={styles.marketIcon}>
                    <Ionicons
                      name={
                        post.post_type === 'promotion'
                          ? 'pricetag-outline'
                          : post.post_type === 'news'
                            ? 'newspaper-outline'
                            : 'cube-outline'
                      }
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.eventContent}>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {post.title}
                    </Text>

                    <Text
                      style={styles.cardDescription}
                      numberOfLines={1}
                    >
                      {post.business?.name || 'Comercio local'}
                    </Text>

                    <Text style={styles.cardLocation} numberOfLines={1}>
                      {post.description || 'Conocé esta propuesta local.'}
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
          ) : (
            <Text style={styles.emptyText}>
              Todavía no hay publicaciones en el Mercado.
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Profesionales destacados"
            subtitle="Algunos de los servicios disponibles."
            onSeeAll={() => openExplore()}
          />

          {loading && services.length === 0 ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : services.length > 0 ? (
            <View style={styles.verticalList}>
              {services.map((service) => (
                <Pressable
                  key={service.id}
                  style={({ pressed }) => [
                    styles.eventCard,
                    pressed && styles.pressed,
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: '/service/[id]',
                      params: { id: service.id },
                    } as never)
                  }
                >
                  {service.avatarUrl ? (
                    <Image
                      source={{ uri: service.avatarUrl }}
                      style={styles.serviceResultIcon}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={styles.serviceResultIcon}>
                      <Ionicons
                        name="briefcase-outline"
                        size={23}
                        color={COLORS.primary}
                      />
                    </View>
                  )}

                  <View style={styles.eventContent}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {service.name}
                    </Text>

                    <Text style={styles.cardDescription} numberOfLines={1}>
                      {service.profession}
                    </Text>

                    <Text style={styles.cardLocation} numberOfLines={1}>
                      {service.category}
                      {' · '}
                      {service.location}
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
          ) : (
            <Text style={styles.emptyText}>
              Todavía no hay servicios publicados.
            </Text>
          )}
        </View>

        <Pressable
          style={styles.messagesBanner}
          onPress={() => router.push('/messages')}
        >
          <View style={styles.messagesIcon}>
            <Ionicons
              name="chatbubbles-outline"
              size={23}
              color={COLORS.primary}
            />
          </View>

          <View style={styles.messagesContent}>
            <Text style={styles.messagesTitle}>
              Tus conversaciones
            </Text>
            <Text style={styles.messagesDescription}>
              Consultá y respondé tus mensajes.
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={21}
            color={COLORS.primary}
          />
        </Pressable>

        <View style={styles.footer}>
          <FormoLogo size={25} showWordmark={false} />
          <Text style={styles.footerText}>
            FORMO · Conectando talentos de nuestra ciudad.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 34,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hero: {
    marginBottom: 23,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#E5F6F3',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.full,
    marginBottom: 15,
    gap: 7,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.turquoise,
  },
  heroBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.dark,
    letterSpacing: 0.8,
  },
  greeting: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.dark,
    lineHeight: 38,
    letterSpacing: -0.8,
  },
  greetingHighlight: {
    color: COLORS.primary,
  },
  welcomeDescription: {
    fontSize: 14,
    color: COLORS.secondary,
    lineHeight: 22,
    marginTop: 10,
    maxWidth: 310,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    paddingHorizontal: 14,
    height: 60,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 34,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.dark,
    paddingVertical: 0,
  },
  searchButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginBottom: 34,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 17,
  },
  sectionHeading: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.dark,
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.secondary,
    lineHeight: 19,
    marginTop: 5,
  },
  seeAll: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  moduleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  moduleCard: {
    width: '48%',
    minHeight: 166,
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  moduleIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  moduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginBottom: 6,
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.dark,
  },
  comingSoonBadge: {
    backgroundColor: '#F1F4F8',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },
  comingSoon: {
    fontSize: 8,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  moduleDescription: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 17,
  },
  moduleArrow: {
    position: 'absolute',
    right: 13,
    top: 13,
  },
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  serviceItem: {
    width: '31%',
    minHeight: 103,
    backgroundColor: COLORS.white,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 9,
  },
  serviceIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#E8EFFD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.dark,
  },
  publishBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dark,
    borderRadius: Radius.large,
    padding: 19,
    marginBottom: 34,
    overflow: 'hidden',
    position: 'relative',
  },
  publishDecoration: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: '#24456A',
    right: -75,
    top: -75,
  },
  publishContent: {
    flex: 1,
    zIndex: 1,
  },
  publishBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 12,
  },
  publishBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.turquoise,
    letterSpacing: 1,
  },
  publishTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.white,
    lineHeight: 27,
  },
  publishDescription: {
    fontSize: 12,
    color: '#CBD7E7',
    lineHeight: 18,
    marginTop: 8,
    maxWidth: 230,
  },
  publishButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.white,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginTop: 16,
  },
  publishButtonText: {
    color: COLORS.dark,
    fontSize: 12,
    fontWeight: '800',
  },
  publishIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#24456A',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    zIndex: 1,
  },
  horizontalList: {
    gap: 12,
    paddingRight: 4,
  },
  businessCard: {
    width: 190,
    minHeight: 165,
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  businessIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#E5F6F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  verticalList: {
    gap: 10,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  eventIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    backgroundColor: '#F0EDFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  marketIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    backgroundColor: '#E5F6F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceResultIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    backgroundColor: '#E8EFFD',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  eventContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.dark,
    marginBottom: 5,
  },
  cardDescription: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 17,
  },
  cardLocation: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 5,
    lineHeight: 16,
  },
  emptyText: {
    color: COLORS.secondary,
    fontSize: 13,
    textAlign: 'center',
    padding: 20,
    backgroundColor: COLORS.white,
    borderRadius: Radius.medium,
  },
  messagesBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    marginBottom: 30,
  },
  messagesIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#E8EFFD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesContent: {
    flex: 1,
    marginLeft: 13,
  },
  messagesTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.dark,
  },
  messagesDescription: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  footerText: {
    color: COLORS.secondary,
    fontSize: 10,
  },
  pressed: {
    opacity: 0.78,
  },
});