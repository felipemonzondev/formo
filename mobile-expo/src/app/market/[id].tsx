
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';

import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  getMarketPost,
  type MarketMedia,
  type MarketPost,
} from '@/data/market-store';

const C = Colors.light;

function MarketVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });

  return (
    <VideoView
      player={player}
      style={styles.video}
      nativeControls
      contentFit="contain"
      fullscreenOptions={{ enable: true }}
    />
  );
}

function MediaItem({ item }: { item: MarketMedia }) {
  if (!item.url) return null;

  if (item.media_type === 'video') {
    return <MarketVideo uri={item.url} />;
  }

  return (
    <Image
      source={{ uri: item.url }}
      style={styles.image}
      resizeMode="cover"
    />
  );
}

export default function MarketPostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [post, setPost] = useState<MarketPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const result = await getMarketPost(id);

        if (active) {
          setPost(result);
        }
      } catch (error) {
        Alert.alert(
          'Error',
          error instanceof Error
            ? error.message
            : 'No se pudo cargar la publicación.',
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (id) {
      load();
    }

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>
          No encontramos esta publicación.
        </Text>
      </View>
    );
  }

  const business = post.business;
  const businessName = business?.name ?? 'Comercio';

  const postType =
    post.post_type === 'product'
      ? 'Producto'
      : post.post_type === 'promotion'
        ? 'Promoción'
        : 'Novedad';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen
        options={{
          title: businessName,
          headerShown: true,
        }}
      />

      <View style={styles.mediaContainer}>
        {post.media?.length ? (
          post.media.map((item) => (
            <MediaItem key={item.id} item={item} />
          ))
        ) : (
          <View style={styles.noMedia}>
            <Text style={styles.noMediaText}>
              Sin imágenes ni videos
            </Text>
          </View>
        )}
      </View>

      <View style={styles.details}>
        <Text style={styles.type}>{postType}</Text>

        <Text style={styles.title}>{post.title}</Text>

        {post.price !== null && (
          <Text style={styles.price}>
            {new Intl.NumberFormat('es-AR', {
              style: 'currency',
              currency: post.currency || 'ARS',
              maximumFractionDigits: 0,
            }).format(post.price)}
          </Text>
        )}

        {post.description ? (
          <Text style={styles.description}>
            {post.description}
          </Text>
        ) : null}

        <View style={styles.divider} />

        <Text style={styles.businessLabel}>
          Publicado por
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.businessCard,
            pressed && styles.pressed,
          ]}
          disabled={!business?.id}
          onPress={() => {
            if (business?.id) {
              router.push({
                pathname: '/business/profile/[id]',
                params: { id: business.id },
              });
            }
          }}
        >
          {business?.logo_url ? (
            <Image
              source={{ uri: business.logo_url }}
              style={styles.businessLogo}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.businessLogoPlaceholder}>
              <Ionicons
                name="storefront-outline"
                size={25}
                color={C.primary}
              />
            </View>
          )}

          <View style={styles.businessInfo}>
            <Text style={styles.businessName}>
              {businessName}
            </Text>

            {business?.category ? (
              <Text style={styles.businessCategory}>
                {business.category}
              </Text>
            ) : null}

            {business?.city ? (
              <Text style={styles.businessContact}>
                {business.city}
              </Text>
            ) : null}
          </View>

          {business?.id ? (
            <View style={styles.profileLink}>
              <Text style={styles.profileLinkText}>
                Ver perfil
              </Text>

              <Ionicons
                name="chevron-forward"
                size={16}
                color={C.primary}
              />
            </View>
          ) : null}
        </Pressable>

        {business?.address ? (
          <Text style={styles.businessContact}>
            Dirección: {business.address}
          </Text>
        ) : null}

        {business?.phone ? (
          <Text style={styles.businessContact}>
            Teléfono: {business.phone}
          </Text>
        ) : null}

        {business?.whatsapp ? (
          <Text style={styles.businessContact}>
            WhatsApp: {business.whatsapp}
          </Text>
        ) : null}

        {business?.instagram ? (
          <Text style={styles.businessContact}>
            Instagram: {business.instagram}
          </Text>
        ) : null}

        <Text
          style={[
            styles.availability,
            !post.is_available && styles.unavailable,
          ]}
        >
          {post.is_available ? 'Disponible' : 'No disponible'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  center: {
    flex: 1,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    paddingBottom: 40,
  },
  mediaContainer: {
    gap: 8,
  },
  image: {
    width: '100%',
    height: 300,
    backgroundColor: '#E2E8F0',
  },
  video: {
    width: '100%',
    height: 260,
    backgroundColor: '#111827',
  },
  noMedia: {
    height: 180,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noMediaText: {
    color: C.textSecondary,
  },
  details: {
    padding: Spacing.four,
    backgroundColor: C.backgroundElement,
    marginTop: 12,
    borderRadius: Radius.large,
    marginHorizontal: Spacing.three,
  },
  type: {
    color: C.primary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  title: {
    color: C.text,
    fontSize: 25,
    fontWeight: '800',
  },
  price: {
    color: C.primary,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 12,
  },
  description: {
    color: C.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 16,
  },
  divider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 20,
  },
  businessLabel: {
    color: C.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  businessCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: C.background,
    borderRadius: Radius.medium,
    padding: 11,
    marginTop: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  businessLogo: {
    width: 52,
    height: 52,
    borderRadius: Radius.medium,
  },
  businessLogoPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.backgroundSelected,
  },
  businessInfo: {
    flex: 1,
  },
  businessName: {
    color: C.text,
    fontSize: 16,
    fontWeight: '800',
  },
  businessCategory: {
    color: C.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  businessContact: {
    color: C.textSecondary,
    fontSize: 13,
    marginTop: 8,
  },
  profileLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  profileLinkText: {
    color: C.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  availability: {
    color: C.success,
    fontWeight: '700',
    marginTop: 18,
  },
  unavailable: {
    color: C.danger,
  },
  notFound: {
    color: C.text,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
