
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

const COLORS = {
  primary: '#2864DC',
  dark: '#172B4D',
  background: '#F4F6FA',
  white: '#FFFFFF',
  secondary: '#64748B',
  border: '#E2E8F0',
};

const modules = [
  {
    id: 'Servicios',
    icon: 'briefcase-outline',
    description: 'Encontrá profesionales y trabajadores.',
    color: '#E8EEFA',
    available: true,
  },
  {
    id: 'Comercios',
    icon: 'storefront-outline',
    description: 'Descubrí negocios de Formosa.',
    color: '#E8F4ED',
    available: false,
  },
  {
    id: 'Eventos',
    icon: 'calendar-outline',
    description: 'Conocé actividades y eventos.',
    color: '#F3EAFE',
    available: false,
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
    color: '#F3EAFE',
  },
  {
    id: '2',
    category: 'Comercios',
    title: 'Descubrí los negocios locales',
    description:
      'Conocé nuevas propuestas y emprendimientos de Formosa.',
    icon: 'storefront-outline',
    color: '#E8F4ED',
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
    openExplore(search.trim() || undefined);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.logo}>FORMO</Text>
              <Text style={styles.logoSubtitle}>
                Tu comunidad, más cerca.
              </Text>
            </View>

            <Pressable
              style={styles.profileButton}
              accessibilityLabel="Mi perfil"
              onPress={() => router.push('/profile')}
            >
              <Ionicons
                name="person-outline"
                size={22}
                color={COLORS.dark}
              />
            </Pressable>
          </View>

          <View style={styles.welcome}>
            <Text style={styles.greeting}>
              ¿Qué estás buscando hoy?
            </Text>
            <Text style={styles.welcomeDescription}>
              Descubrí todo lo que Formosa tiene para ofrecerte.
            </Text>
          </View>

          <Pressable
            style={styles.searchContainer}
            onPress={handleSearch}
          >
            <Ionicons
              name="search-outline"
              size={21}
              color={COLORS.secondary}
            />

            <TextInput
              style={styles.searchInput}
              placeholder="Buscar servicios y profesionales..."
              placeholderTextColor="#94A3B8"
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              onSubmitEditing={handleSearch}
              onPressIn={() => undefined}
            />

            {search.length > 0 ? (
              <Pressable
                onPress={(event) => {
                  event.stopPropagation();
                  setSearch('');
                }}
              >
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={COLORS.secondary}
                />
              </Pressable>
            ) : (
              <Pressable onPress={handleSearch}>
                <Ionicons
                  name="arrow-forward-circle"
                  size={25}
                  color={COLORS.primary}
                />
              </Pressable>
            )}
          </Pressable>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Explorá FORMO
            </Text>

            <View style={styles.moduleGrid}>
              {modules.map((module) => (
                <Pressable
                  key={module.id}
                  style={styles.moduleCard}
                  onPress={() => {
                    if (module.available) {
                      openExplore();
                    } else {
                      // Módulo informativo: todavía no tiene pantalla.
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
                      size={25}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.moduleTitleRow}>
                    <Text style={styles.moduleTitle}>
                      {module.id}
                    </Text>
                    {!module.available && (
                      <Text style={styles.comingSoon}>Próximamente</Text>
                    )}
                  </View>

                  <Text style={styles.moduleDescription}>
                    {module.description}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Servicios para vos
              </Text>
              <Text style={styles.sectionSubtitle}>
                Encontrá personas que ofrecen servicios en tu zona.
              </Text>
            </View>

            <View style={styles.serviceGrid}>
              {serviceCategories.map((category) => (
                <Pressable
                  key={category.name}
                  style={styles.serviceItem}
                  onPress={() => openExplore(category.name)}
                >
                  <Ionicons
                    name={category.icon}
                    size={23}
                    color={COLORS.primary}
                  />
                  <Text style={styles.serviceName}>
                    {category.name}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              style={styles.exploreButton}
              onPress={() => openExplore()}
            >
              <Text style={styles.exploreButtonText}>
                Ver todos los servicios
              </Text>
              <Ionicons
                name="arrow-forward"
                size={17}
                color={COLORS.white}
              />
            </Pressable>
          </View>

          <View style={styles.publishBanner}>
            <View style={styles.publishContent}>
              <Text style={styles.publishTitle}>
                ¿Ofrecés algún servicio?
              </Text>
              <Text style={styles.publishDescription}>
                Publicalo en FORMO y conectá con personas de tu ciudad.
              </Text>

              <Pressable
                style={styles.publishButton}
                onPress={() => router.push('/publish')}
              >
                <Text style={styles.publishButtonText}>
                  Publicar servicio
                </Text>
                <Ionicons
                  name="add"
                  size={18}
                  color={COLORS.primary}
                />
              </Pressable>
            </View>

            <View style={styles.publishIcon}>
              <Ionicons
                name="briefcase"
                size={34}
                color={COLORS.primary}
              />
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Descubrí tu comunidad
              </Text>
              <Text style={styles.sectionSubtitle}>
                Novedades, propuestas y actividades locales.
              </Text>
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
                    size={25}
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

          <View style={styles.messagesBanner}>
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

            <Pressable
              onPress={() => router.push('/messages')}
              style={styles.messagesArrow}
            >
              <Ionicons
                name="chevron-forward"
                size={21}
                color={COLORS.primary}
              />
            </Pressable>
          </View>

          <Text style={styles.footer}>
            FORMO · Conectando personas y servicios de nuestra ciudad.
          </Text>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  logo: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1.5,
  },
  logoSubtitle: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 2,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  welcome: {
    marginBottom: 22,
  },
  greeting: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.dark,
    marginBottom: 8,
  },
  welcomeDescription: {
    fontSize: 14,
    color: COLORS.secondary,
    lineHeight: 21,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 15,
    height: 54,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 30,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: COLORS.dark,
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.dark,
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.secondary,
    lineHeight: 19,
  },
  moduleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
  },
  moduleCard: {
    width: '48%',
    minHeight: 150,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  moduleIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  moduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginBottom: 5,
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.dark,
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
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  serviceItem: {
    width: '31%',
    minHeight: 85,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  serviceName: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.dark,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 13,
    marginTop: 15,
  },
  exploreButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  publishBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8EEFA',
    borderRadius: 18,
    padding: 18,
    marginBottom: 30,
  },
  publishContent: {
    flex: 1,
  },
  publishTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.dark,
  },
  publishDescription: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 18,
    marginTop: 7,
  },
  publishButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.white,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 13,
  },
  publishButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  publishIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activityIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  activityContent: {
    flex: 1,
  },
  activityCategory: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '700',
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
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 25,
  },
  messagesIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#E8EEFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesContent: {
    flex: 1,
    marginLeft: 12,
  },
  messagesTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.dark,
  },
  messagesDescription: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 4,
  },
  messagesArrow: {
    padding: 5,
  },
  footer: {
    textAlign: 'center',
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 5,
  },
});
