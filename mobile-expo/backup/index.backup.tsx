
import { useMemo, useState } from 'react';
import {
  Image,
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
  lightBlue: '#E8EEFA',
};

type Category = 'Todo' | 'Comercios' | 'Eventos' | 'Comunidad';

type Post = {
  id: string;
  category: Exclude<Category, 'Todo'>;
  title: string;
  description: string;
  author: string;
  date: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
};

const categories: {
  id: Category;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'Todo', icon: 'apps-outline' },
  { id: 'Comercios', icon: 'storefront-outline' },
  { id: 'Eventos', icon: 'calendar-outline' },
  { id: 'Comunidad', icon: 'people-outline' },
];

const posts: Post[] = [
  {
    id: '1',
    category: 'Eventos',
    title: 'Encuentros y actividades para compartir',
    description:
      'Descubrí propuestas y actividades organizadas por personas de tu comunidad.',
    author: 'Comunidad FORMO',
    date: 'Recientemente',
    icon: 'calendar-outline',
    color: '#E8F4ED',
  },
  {
    id: '2',
    category: 'Comercios',
    title: 'Conocé los comercios de tu ciudad',
    description:
      'Encontrá productos, servicios y nuevas propuestas de negocios locales.',
    author: 'Comunidad FORMO',
    date: 'Recientemente',
    icon: 'storefront-outline',
    color: '#E8EEFA',
  },
  {
    id: '3',
    category: 'Comunidad',
    title: 'Una comunidad más conectada',
    description:
      'Compartí información, novedades e iniciativas con otras personas.',
    author: 'Comunidad FORMO',
    date: 'Recientemente',
    icon: 'people-outline',
    color: '#F3EAFE',
  },
];

export default function HomeScreen() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<Category>('Todo');

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesCategory =
        selectedCategory === 'Todo' ||
        post.category === selectedCategory;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        post.title.toLowerCase().includes(query) ||
        post.description.toLowerCase().includes(query) ||
        post.category.toLowerCase().includes(query) ||
        post.author.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [search, selectedCategory]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>FORMO</Text>
            <Text style={styles.logoSubtitle}>
              Conectamos tu comunidad
            </Text>
          </View>

          <Pressable
            style={styles.profileButton}
            accessibilityLabel="Ir al perfil"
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
            ¿Qué está pasando cerca tuyo?
          </Text>
          <Text style={styles.welcomeDescription}>
            Descubrí lo que sucede en tu comunidad.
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
            placeholder="Buscar comercios, eventos..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons
                name="close-circle"
                size={20}
                color={COLORS.secondary}
              />
            </Pressable>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Explorá FORMO
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categories}
          >
            {categories.map((category) => {
              const active = selectedCategory === category.id;

              return (
                <Pressable
                  key={category.id}
                  onPress={() => setSelectedCategory(category.id)}
                  style={[
                    styles.category,
                    active && styles.categoryActive,
                  ]}
                >
                  <Ionicons
                    name={category.icon}
                    size={19}
                    color={active ? COLORS.white : COLORS.dark}
                  />
                  <Text
                    style={[
                      styles.categoryText,
                      active && styles.categoryTextActive,
                    ]}
                  >
                    {category.id}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.feedSection}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Lo que sucede en tu comunidad
              </Text>
              <Text style={styles.sectionSubtitle}>
                Descubrí las últimas novedades.
              </Text>
            </View>
          </View>

          {filteredPosts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="search-outline"
                size={32}
                color={COLORS.secondary}
              />
              <Text style={styles.emptyTitle}>
                No encontramos resultados
              </Text>
              <Text style={styles.emptyText}>
                Probá con otra búsqueda o categoría.
              </Text>
            </View>
          ) : (
            filteredPosts.map((post) => (
              <View key={post.id} style={styles.post}>
                <View style={styles.postHeader}>
                  <View
                    style={[
                      styles.postIcon,
                      { backgroundColor: post.color },
                    ]}
                  >
                    <Ionicons
                      name={post.icon}
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.postAuthorContainer}>
                    <Text style={styles.postAuthor}>
                      {post.author}
                    </Text>
                    <Text style={styles.postDate}>
                      {post.date}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityLabel="Más opciones"
                    hitSlop={10}
                  >
                    <Ionicons
                      name="ellipsis-horizontal"
                      size={22}
                      color={COLORS.secondary}
                    />
                  </Pressable>
                </View>

                <View style={styles.postContent}>
                  <Text style={styles.postCategory}>
                    {post.category}
                  </Text>

                  <Text style={styles.postTitle}>
                    {post.title}
                  </Text>

                  <Text style={styles.postDescription}>
                    {post.description}
                  </Text>
                </View>

                <View style={styles.postFooter}>
                  <Pressable style={styles.postAction}>
                    <Ionicons
                      name="heart-outline"
                      size={19}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.postActionText}>
                      Me gusta
                    </Text>
                  </Pressable>

                  <Pressable style={styles.postAction}>
                    <Ionicons
                      name="chatbubble-outline"
                      size={18}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.postActionText}>
                      Comentar
                    </Text>
                  </Pressable>

                  <Pressable style={styles.postAction}>
                    <Ionicons
                      name="share-social-outline"
                      size={18}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.postActionText}>
                      Compartir
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            FORMO · Tu comunidad, más cerca.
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
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  logo: {
    fontSize: 27,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 2,
  },
  logoSubtitle: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 2,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  welcome: {
    marginTop: 18,
    marginBottom: 20,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.dark,
    lineHeight: 31,
  },
  welcomeDescription: {
    fontSize: 14,
    color: COLORS.secondary,
    marginTop: 7,
  },
  searchContainer: {
    height: 54,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 11,
    color: COLORS.dark,
    fontSize: 14,
  },
  section: {
    marginTop: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.dark,
  },
  categories: {
    gap: 10,
    paddingVertical: 16,
  },
  category: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.dark,
  },
  categoryTextActive: {
    color: COLORS.white,
  },
  feedSection: {
    marginTop: 14,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionSubtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 5,
  },
  post: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 11,
  },
  postIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postAuthorContainer: {
    flex: 1,
  },
  postAuthor: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.dark,
  },
  postDate: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 3,
  },
  postContent: {
    paddingHorizontal: 16,
    paddingBottom: 17,
  },
  postCategory: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    marginBottom: 7,
  },
  postTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.dark,
  },
  postDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.secondary,
    marginTop: 7,
  },
  postFooter: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  postAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  postActionText: {
    fontSize: 11,
    color: COLORS.secondary,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: COLORS.white,
    borderRadius: 15,
  },
  emptyTitle: {
    color: COLORS.dark,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 12,
  },
  emptyText: {
    color: COLORS.secondary,
    marginTop: 6,
    fontSize: 12,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  footerText: {
    fontSize: 11,
    color: COLORS.secondary,
  },
});

