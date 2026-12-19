
import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import FormoLogo from '@/components/formo-logo';
import { Brand, Colors, Radius, Spacing } from '@/constants/theme';

const COLORS = {
  primary: Brand.primary,
  dark: Brand.navy,
  background: Brand.background,
  white: Brand.white,
  secondary: Colors.light.textSecondary,
  border: Colors.light.border,
  turquoise: Brand.turquoise,
};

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

const activities = [
  {
    id: '1',
    category: 'Comunidad',
    title: 'Una comunidad más conectada',
    description:
      'Compartí información, novedades e iniciativas con otras personas.',
    icon: 'people-outline',
    color: '#F0EDFF',
  },
  {
    id: '2',
    category: 'Comercios',
    title: 'Descubrí los negocios locales',
    description:
      'Conocé nuevas propuestas y emprendimientos de Formosa.',
    icon: 'storefront-outline',
    color: '#E5F6F3',
  },
  {
    id: '3',
    category: 'Eventos',
    title: 'Encontrá actividades cerca tuyo',
    description:
      'Descubrí propuestas y actividades de tu comunidad.',
    icon: 'calendar-outline',
    color: '#FFF1E6',
  },
] as const;

export default function HomeScreen() {
  const [search, setSearch] = useState('');

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return activities;

    return activities.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query),
    );
  }, [search]);

  const openExplore = (category?: string) => {
    router.push({
      pathname: '/explore',
      params: category ? { category } : {},
    } as never);
  };

  const handleSearch = () => {
    const query = search.trim();

    if (!query) {
      openExplore();
      return;
    }

    router.push({
      pathname: '/explore',
      params: { search: query },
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
            Encontrá servicios, descubrí talentos y conectá con personas
            de tu ciudad.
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
            placeholder="¿Qué servicio necesitás?"
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            onSubmitEditing={handleSearch}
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
            onPress={handleSearch}
            accessibilityLabel="Buscar servicios"
          >
            <Ionicons
              name="arrow-forward"
              size={19}
              color={COLORS.white}
            />
          </Pressable>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Explorá FORMO</Text>
              <Text style={styles.sectionSubtitle}>
                Todo lo que podés descubrir.
              </Text>
            </View>
          </View>

          <View style={styles.moduleGrid}>
            {modules.map((module) => (
              <Pressable
                key={module.id}
                style={({ pressed }) => [
                  styles.moduleCard,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  if (module.id === 'Servicios') {
                    openExplore();
                  } else if (module.id === 'Comercios') {
                    router.push('/market' as never);
                  } else if (module.id === 'Eventos') {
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
                  {!module.available && (
                    <View style={styles.comingSoonBadge}>
                      <Text style={styles.comingSoon}>
                        Próximamente
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={styles.moduleDescription}>
                  {module.description}
                </Text>

                {module.available && (
                  <View style={styles.moduleArrow}>
                    <Ionicons
                      name="arrow-forward"
                      size={15}
                      color={COLORS.primary}
                    />
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Servicios para vos
              </Text>
              <Text style={styles.sectionSubtitle}>
                Encontrá lo que necesitás cerca tuyo.
              </Text>
            </View>
            <Pressable onPress={() => openExplore()}>
              <Text style={styles.seeAll}>Ver todos</Text>
            </Pressable>
          </View>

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
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Descubrí tu comunidad
              </Text>
              <Text style={styles.sectionSubtitle}>
                Novedades y propuestas locales.
              </Text>
            </View>
          </View>

          {filteredActivities.map((activity) => (
            <View key={activity.id} style={styles.activityCard}>
              <View
                style={[
                  styles.activityIcon,
                  { backgroundColor: activity.color },
                ]}
              >
                <Ionicons
                  name={activity.icon}
                  size={24}
                  color={COLORS.primary}
                />
              </View>

              <View style={styles.activityContent}>
                <Text style={styles.activityCategory}>
                  {activity.category}
                </Text>
                <Text style={styles.activityTitle}>
                  {activity.title}
                </Text>
                <Text style={styles.activityDescription}>
                  {activity.description}
                </Text>
              </View>
            </View>
          ))}

          {filteredActivities.length === 0 && (
            <Text style={styles.emptyText}>
              No encontramos resultados para tu búsqueda.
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
    fontSize: 14,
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
  activityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.white,
    borderRadius: Radius.large,
    padding: 15,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activityIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  activityContent: {
    flex: 1,
  },
  activityCategory: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.dark,
    marginBottom: 5,
  },
  activityDescription: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 18,
  },
  emptyText: {
    color: COLORS.secondary,
    fontSize: 13,
    textAlign: 'center',
    padding: 20,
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

