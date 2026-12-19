
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  getBusinesses,
  getMarketPosts,
  type Business,
  type MarketPost,
} from '@/data/market-store';

const C = Colors.light;

function formatPrice(price: number | null, currency: string) {
  if (price === null) return 'Consultar precio';

  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: currency || 'ARS',
    maximumFractionDigits: 0,
  }).format(price);
}

function MarketPostCard({ item }: { item: MarketPost }) {
  const firstImage = item.media?.find(
    (media) => media.media_type === 'image' && media.url,
  );

  const hasVideo = item.media?.some(
    (media) => media.media_type === 'video',
  );

  const typeLabel =
    item.post_type === 'product'
      ? 'Producto'
      : item.post_type === 'promotion'
        ? 'Promoción'
        : 'Novedad';

  return (
    <Pressable
      style={({ pressed }) => [
        styles.postCard,
        pressed && styles.pressed,
      ]}
      onPress={() => router.push(`/market/${item.id}`)}
    >
      {firstImage?.url ? (
        <Image
          source={{ uri: firstImage.url }}
          style={styles.postImage}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.postImagePlaceholder}>
          <Ionicons
            name={hasVideo ? 'videocam-outline' : 'storefront-outline'}
            size={34}
            color={C.primary}
          />
          {hasVideo ? (
            <Text style={styles.videoLabel}>Video</Text>
          ) : null}
        </View>
      )}

      <View style={styles.postInfo}>
        <Text style={styles.postType}>{typeLabel}</Text>
        <Text style={styles.postTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.postPrice}>
          {formatPrice(item.price, item.currency)}
        </Text>
      </View>
    </Pressable>
  );
}

export default function PublicBusinessProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [business, setBusiness] = useState<Business | null>(null);
  const [posts, setPosts] = useState<MarketPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [postsError, setPostsError] = useState('');

  const load = useCallback(async (refresh = false) => {
    if (!id || typeof id !== 'string') {
      setError('No encontramos el comercio solicitado.');
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');
    setPostsError('');

    const [businessResult, postsResult] = await Promise.allSettled([
      getBusinesses(),
      getMarketPosts({ businessId: id }),
    ]);

    if (businessResult.status === 'fulfilled') {
      const selectedBusiness =
        businessResult.value.find((item) => item.id === id) ?? null;

      setBusiness(selectedBusiness);

      if (!selectedBusiness) {
        setError('Este comercio no está disponible.');
      }
    } else {
      console.error(
        'Error al cargar el comercio:',
        businessResult.reason,
      );

      setBusiness(null);
      setError(
        businessResult.reason instanceof Error
          ? businessResult.reason.message
          : 'No se pudo cargar el perfil del comercio.',
      );
    }

    if (postsResult.status === 'fulfilled') {
      setPosts(postsResult.value);
    } else {
      console.error(
        'Error al cargar publicaciones:',
        postsResult.reason,
      );

      setPosts([]);
      setPostsError(
        postsResult.reason instanceof Error
          ? postsResult.reason.message
          : 'No se pudieron cargar las publicaciones.',
      );
    }

    setLoading(false);
    setRefreshing(false);
  }, [id]);

  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      if (!id || typeof id !== 'string') {
        if (mounted) {
          setError('No encontramos el comercio solicitado.');
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError('');
      setPostsError('');

      const [businessResult, postsResult] = await Promise.allSettled([
        getBusinesses(),
        getMarketPosts({ businessId: id }),
      ]);

      if (!mounted) return;

      if (businessResult.status === 'fulfilled') {
        const selectedBusiness =
          businessResult.value.find((item) => item.id === id) ?? null;

        setBusiness(selectedBusiness);

        if (!selectedBusiness) {
          setError('Este comercio no está disponible.');
        }
      } else {
        console.error(
          'Error al cargar el comercio:',
          businessResult.reason,
        );

        setBusiness(null);
        setError(
          businessResult.reason instanceof Error
            ? businessResult.reason.message
            : 'No se pudo cargar el perfil del comercio.',
        );
      }

      if (postsResult.status === 'fulfilled') {
        setPosts(postsResult.value);
      } else {
        console.error(
          'Error al cargar publicaciones:',
          postsResult.reason,
        );

        setPosts([]);
        setPostsError(
          postsResult.reason instanceof Error
            ? postsResult.reason.message
            : 'No se pudieron cargar las publicaciones.',
        );
      }

      setLoading(false);
    };

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={styles.loadingText}>Cargando comercio...</Text>
      </View>
    );
  }

  if (!business) {
    return (
      <View style={styles.center}>
        <Ionicons
          name="storefront-outline"
          size={42}
          color={C.textSecondary}
        />
        <Text style={styles.notFoundTitle}>Comercio no disponible</Text>
        <Text style={styles.notFoundText}>
          {error || 'No encontramos el comercio solicitado.'}
        </Text>
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Volver</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load(true)}
          tintColor={C.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen
        options={{
          title: business.name,
          headerShown: true,
        }}
      />

      <View style={styles.coverContainer}>
        {business.cover_url ? (
          <Image
            source={{ uri: business.cover_url }}
            style={styles.cover}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.coverPlaceholder}>
            <Ionicons
              name="storefront-outline"
              size={46}
              color="#FFFFFF"
            />
          </View>
        )}
      </View>

      <View style={styles.businessHeader}>
        <View style={styles.logoContainer}>
          {business.logo_url ? (
            <Image
              source={{ uri: business.logo_url }}
              style={styles.logo}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Ionicons
                name="storefront-outline"
                size={34}
                color={C.primary}
              />
            </View>
          )}
        </View>

        <View style={styles.businessHeading}>
          <Text style={styles.businessName}>{business.name}</Text>
          <Text style={styles.category}>{business.category}</Text>
          <View style={styles.locationRow}>
            <Ionicons
              name="location-outline"
              size={15}
              color={C.textSecondary}
            />
            <Text style={styles.location}>
              {[business.address, business.city]
                .filter(Boolean)
                .join(', ') || 'Formosa'}
            </Text>
          </View>
        </View>
      </View>

      {business.description ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sobre el comercio</Text>
          <Text style={styles.description}>{business.description}</Text>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Información y contacto</Text>

        {business.hours ? (
          <View style={styles.infoRow}>
            <Ionicons
              name="time-outline"
              size={19}
              color={C.primary}
            />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Horarios</Text>
              <Text style={styles.infoValue}>{business.hours}</Text>
            </View>
          </View>
        ) : null}

        {business.address || business.city ? (
          <View style={styles.infoRow}>
            <Ionicons
              name="location-outline"
              size={19}
              color={C.primary}
            />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Dirección</Text>
              <Text style={styles.infoValue}>
                {[business.address, business.city]
                  .filter(Boolean)
                  .join(', ')}
              </Text>
            </View>
          </View>
        ) : null}

        {business.phone ? (
          <View style={styles.infoRow}>
            <Ionicons
              name="call-outline"
              size={19}
              color={C.primary}
            />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Teléfono</Text>
              <Text style={styles.infoValue}>{business.phone}</Text>
            </View>
          </View>
        ) : null}

        {business.whatsapp ? (
          <View style={styles.infoRow}>
            <Ionicons
              name="logo-whatsapp"
              size={19}
              color={C.primary}
            />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>WhatsApp</Text>
              <Text style={styles.infoValue}>{business.whatsapp}</Text>
            </View>
          </View>
        ) : null}

        {business.instagram ? (
          <View style={styles.infoRow}>
            <Ionicons
              name="logo-instagram"
              size={19}
              color={C.primary}
            />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Instagram</Text>
              <Text style={styles.infoValue}>{business.instagram}</Text>
            </View>
          </View>
        ) : null}

        {business.website ? (
          <View style={styles.infoRow}>
            <Ionicons
              name="globe-outline"
              size={19}
              color={C.primary}
            />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Sitio web</Text>
              <Text style={styles.infoValue}>{business.website}</Text>
            </View>
          </View>
        ) : null}

        {!business.hours &&
        !business.address &&
        !business.phone &&
        !business.whatsapp &&
        !business.instagram &&
        !business.website ? (
          <Text style={styles.emptyInfo}>
            Este comercio todavía no agregó información de contacto.
          </Text>
        ) : null}
      </View>

      <View style={styles.postsSection}>
        <View style={styles.postsHeader}>
          <View>
            <Text style={styles.sectionTitle}>Publicaciones</Text>
            <Text style={styles.postsSubtitle}>
              Productos, promociones y novedades
            </Text>
          </View>
          <Text style={styles.postsCount}>{posts.length}</Text>
        </View>

        {postsError ? (
          <View style={styles.emptyPosts}>
            <Ionicons
              name="alert-circle-outline"
              size={34}
              color={C.textSecondary}
            />
            <Text style={styles.emptyPostsTitle}>
              No se pudieron cargar las publicaciones
            </Text>
            <Text style={styles.emptyPostsText}>{postsError}</Text>
            <Pressable
              style={styles.backButton}
              onPress={() => load(true)}
            >
              <Text style={styles.backButtonText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : posts.length > 0 ? (
          <View style={styles.postsGrid}>
            {posts.map((item) => (
              <View key={item.id} style={styles.postWrapper}>
                <MarketPostCard item={item} />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyPosts}>
            <Ionicons
              name="pricetag-outline"
              size={34}
              color={C.textSecondary}
            />
            <Text style={styles.emptyPostsTitle}>
              Todavía no hay publicaciones
            </Text>
            <Text style={styles.emptyPostsText}>
              Cuando este comercio publique productos o novedades, aparecerán acá.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  content: {
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.background,
    padding: 28,
  },
  loadingText: {
    color: C.textSecondary,
    marginTop: 12,
  },
  coverContainer: {
    height: 190,
    backgroundColor: C.primary,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primary,
  },
  businessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: 16,
    paddingBottom: 20,
    gap: 14,
  },
  logoContainer: {
    width: 82,
    height: 82,
    borderRadius: Radius.large,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: C.backgroundElement,
    backgroundColor: C.backgroundElement,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  logoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.backgroundSelected,
  },
  businessHeading: {
    flex: 1,
  },
  businessName: {
    color: C.text,
    fontSize: 21,
    fontWeight: '900',
  },
  category: {
    color: C.primary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 7,
  },
  location: {
    color: C.textSecondary,
    fontSize: 12,
    flex: 1,
  },
  section: {
    marginHorizontal: Spacing.three,
    marginBottom: 14,
    padding: Spacing.four,
    borderRadius: Radius.large,
    backgroundColor: C.backgroundElement,
    borderWidth: 1,
    borderColor: C.border,
  },
  sectionTitle: {
    color: C.text,
    fontSize: 17,
    fontWeight: '900',
  },
  description: {
    color: C.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 17,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    color: C.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  infoValue: {
    color: C.text,
    fontSize: 13,
    marginTop: 3,
    lineHeight: 19,
  },
  emptyInfo: {
    color: C.textSecondary,
    fontSize: 13,
    marginTop: 12,
    lineHeight: 20,
  },
  postsSection: {
    paddingHorizontal: Spacing.three,
    marginTop: 8,
  },
  postsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  postsSubtitle: {
    color: C.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  postsCount: {
    color: C.primary,
    fontSize: 14,
    fontWeight: '900',
    backgroundColor: C.backgroundSelected,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  postWrapper: {
    width: '48.5%',
    marginBottom: 12,
  },
  postCard: {
    backgroundColor: C.backgroundElement,
    borderRadius: Radius.large,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
  },
  postImage: {
    width: '100%',
    height: 135,
    backgroundColor: C.backgroundSelected,
  },
  postImagePlaceholder: {
    height: 135,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.backgroundSelected,
  },
  videoLabel: {
    color: C.primary,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 6,
  },
  postInfo: {
    padding: 11,
  },
  postType: {
    color: C.primary,
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  postTitle: {
    color: C.text,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 6,
    minHeight: 36,
  },
  postPrice: {
    color: C.primary,
    fontSize: 12,
    fontWeight: '900',
    marginTop: 8,
  },
  emptyPosts: {
    alignItems: 'center',
    padding: 28,
    borderRadius: Radius.large,
    backgroundColor: C.backgroundElement,
    borderWidth: 1,
    borderColor: C.border,
  },
  emptyPostsTitle: {
    color: C.text,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 12,
  },
  emptyPostsText: {
    color: C.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 7,
  },
  notFoundTitle: {
    color: C.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 14,
  },
  notFoundText: {
    color: C.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  backButton: {
    backgroundColor: C.primary,
    borderRadius: Radius.medium,
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginTop: 20,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.8,
  },
});
