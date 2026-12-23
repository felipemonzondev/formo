
import { useCallback, useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import FormoLogo from '@/components/formo-logo';
import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import type { Service } from '@/data/services';
import { getService } from '@/data/service-store';
import { startConversation } from '@/data/conversations';

const C = Colors.light;

export default function ServiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const serviceId = Array.isArray(id) ? id[0] : id;

  const { isGuest, isAuthenticated, loading: authLoading } = useAuth();

  const [service, setService] = useState<Service | undefined>();
  const [loading, setLoading] = useState(true);
  const [contacting, setContacting] = useState(false);
  const [loadError, setLoadError] = useState('');

  const requestRef = useRef(0);
  const contactingRef = useRef(false);

  const loadService = useCallback(async () => {
    const requestId = ++requestRef.current;

    if (!serviceId) {
      setService(undefined);
      setLoadError('El servicio solicitado no es válido.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadError('');

      const result = await getService(serviceId);

      if (requestId !== requestRef.current) return;

      setService(result);
      if (!result) {
        setLoadError('Es posible que esta publicación ya no esté disponible.');
      }
    } catch (error) {
      if (requestId !== requestRef.current) return;

      console.error('Error cargando servicio:', error);
      setService(undefined);
      setLoadError(
        error instanceof Error
          ? error.message
          : 'No se pudo cargar el servicio.',
      );
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, [serviceId]);

  useEffect(() => {
    void loadService();

    return () => {
      requestRef.current += 1;
    };
  }, [loadService]);

  const handleContact = async () => {
    if (!service || contactingRef.current) return;

    if (authLoading) return;

    if (!isAuthenticated || isGuest) {
      Alert.alert(
        'Necesitás una cuenta',
        'Creá una cuenta o iniciá sesión para contactar al profesional.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Iniciar sesión',
            onPress: () => router.push('/login'),
          },
          {
            text: 'Crear cuenta',
            onPress: () => router.push('/register'),
          },
        ],
      );
      return;
    }

    contactingRef.current = true;
    setContacting(true);

    try {
      const conversation = await startConversation(service.id);

      router.push({
        pathname: '/chat/[id]',
        params: { id: conversation.id },
      });
    } catch (error) {
      const description =
        error instanceof Error
          ? error.message
          : 'No se pudo iniciar la conversación. Intentá nuevamente.';

      Alert.alert('No se pudo iniciar el chat', description);
    } finally {
      contactingRef.current = false;
      setContacting(false);
    }
  };

  if (loading || authLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={Brand.primary} />
          <Text style={styles.loadingText}>Cargando servicio...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!service) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.stateContainer}>
          <View style={styles.stateIcon}>
            <Ionicons
              name="search-outline"
              size={38}
              color={Brand.primary}
            />
          </View>

          <Text style={styles.notFoundTitle}>
            Servicio no disponible
          </Text>

          <Text style={styles.notFoundDescription}>
            {loadError || 'Es posible que esta publicación ya no esté disponible.'}
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => {
              setLoading(true);
              void loadService();
            }}
          >
            <Text style={styles.primaryButtonText}>Reintentar</Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.back()}
          >
            <Text style={styles.secondaryButtonText}>Volver</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={21} color={Brand.navy} />
          </Pressable>

          <FormoLogo size={32} />

          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroAvatar}>
              <Text style={styles.heroEmoji}>{service.emoji}</Text>
            </View>

            {service.featured && (
              <View style={styles.featuredBadge}>
                <Ionicons
                  name="sparkles"
                  size={12}
                  color={Brand.primary}
                />
                <Text style={styles.featuredBadgeText}>DESTACADO</Text>
              </View>
            )}
          </View>

          <Text style={styles.category}>{service.category}</Text>

          <Text style={styles.profession}>{service.profession}</Text>

          <View style={styles.providerRow}>
            <View style={styles.providerAvatar}>
              {service.avatarUrl ? (
                <Image
                  source={{ uri: service.avatarUrl }}
                  style={styles.providerAvatarImage}
                  contentFit="cover"
                  transition={150}
                />
              ) : (
                <Ionicons
                  name="person"
                  size={17}
                  color={Brand.primary}
                />
              )}
            </View>

            <Text style={styles.providerName}>{service.name}</Text>
          </View>

          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={15} color="#D99A28" />
            <Text style={styles.ratingText}>{service.rating}</Text>
            <Text style={styles.ratingLabel}>
              {service.rating === 'Nuevo'
                ? 'Nuevo en FORMO'
                : 'Valoración'}
            </Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.sectionHeading}>
            <View style={styles.headingIcon}>
              <Ionicons
                name="document-text-outline"
                size={19}
                color={Brand.primary}
              />
            </View>
            <Text style={styles.sectionTitle}>Sobre este servicio</Text>
          </View>

          <Text style={styles.description}>
            {service.description?.trim() ||
              'El profesional todavía no agregó una descripción.'}
          </Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.sectionHeading}>
            <View style={styles.headingIcon}>
              <Ionicons
                name="information-circle-outline"
                size={19}
                color={Brand.primary}
              />
            </View>
            <Text style={styles.sectionTitle}>Información del servicio</Text>
          </View>

          <InfoRow
            icon="location-outline"
            label="Ubicación"
            value={service.location}
          />

          <InfoRow
            icon="grid-outline"
            label="Categoría"
            value={service.category}
          />

          <InfoRow
            icon="time-outline"
            label="Disponibilidad"
            value={service.availability}
          />

          <InfoRow
            icon="ribbon-outline"
            label="Experiencia"
            value={service.experience}
          />
        </View>

        <View style={styles.priceCard}>
          <View style={styles.priceIcon}>
            <Ionicons
              name="pricetag-outline"
              size={21}
              color={Brand.primary}
            />
          </View>

          <View style={styles.priceInfo}>
            <Text style={styles.priceLabel}>Precio del servicio</Text>
            <Text style={styles.priceValue}>{service.price}</Text>
            <Text style={styles.priceHint}>
              Consultá los detalles directamente con el profesional.
            </Text>
          </View>
        </View>

        <View style={styles.contactSection}>
          <Text style={styles.contactTitle}>
            ¿Te interesa este servicio?
          </Text>

          <Text style={styles.contactDescription}>
            Contactá directamente al profesional para consultar
            disponibilidad y coordinar el trabajo.
          </Text>

          <Pressable
            disabled={contacting}
            style={({ pressed }) => [
              styles.contactButton,
              pressed && styles.pressed,
              contacting && styles.disabledButton,
            ]}
            onPress={handleContact}
          >
            {contacting ? (
              <ActivityIndicator color={Brand.white} />
            ) : (
              <>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={20}
                  color={Brand.white}
                />
                <Text style={styles.contactButtonText}>
                  Enviar mensaje
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={Brand.white}
                />
              </>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <FormoLogo size={26} />
          <Text style={styles.footerText}>
            Conectamos talentos. Impulsamos Formosa.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoRowIcon}>
        <Ionicons name={icon} size={19} color={C.textSecondary} />
      </View>

      <View style={styles.infoTextContainer}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value || 'No especificado'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 38,
  },
  header: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  headerSpacer: {
    width: 42,
  },
  hero: {
    alignItems: 'center',
    backgroundColor: C.backgroundElement,
    borderRadius: Radius.extraLarge,
    padding: Spacing.four,
    marginTop: Spacing.three,
    borderWidth: 1,
    borderColor: C.border,
  },
  heroTop: {
    width: '100%',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  heroAvatar: {
    width: 100,
    height: 100,
    borderRadius: 30,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEmoji: {
    fontSize: 49,
  },
  featuredBadge: {
    position: 'absolute',
    right: 0,
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.backgroundSelected,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  featuredBadgeText: {
    color: Brand.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  category: {
    color: Brand.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 7,
  },
  profession: {
    color: Brand.navy,
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '900',
    textAlign: 'center',
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  providerAvatar: {
    width: 29,
    height: 29,
    borderRadius: 15,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  providerAvatarImage: {
    width: '100%',
    height: '100%',
  },
  providerName: {
    color: C.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF7E7',
    borderRadius: Radius.full,
    paddingHorizontal: 13,
    paddingVertical: 9,
    marginTop: 17,
  },
  ratingText: {
    color: '#A96F12',
    fontSize: 12,
    fontWeight: '900',
  },
  ratingLabel: {
    color: C.textSecondary,
    fontSize: 10,
  },
  infoCard: {
    backgroundColor: C.backgroundElement,
    borderRadius: Radius.large,
    padding: Spacing.three,
    marginTop: Spacing.three,
    borderWidth: 1,
    borderColor: C.border,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  headingIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: Brand.navy,
    flex: 1,
  },
  description: {
    fontSize: 13,
    lineHeight: 22,
    color: C.textSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  infoRowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    color: C.textSecondary,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 13,
    color: Brand.navy,
    fontWeight: '800',
  },
  priceCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: C.backgroundSelected,
    borderRadius: Radius.large,
    padding: Spacing.three,
    marginTop: Spacing.three,
    borderWidth: 1,
    borderColor: '#D9E5FC',
  },
  priceIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: C.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  priceInfo: {
    flex: 1,
  },
  priceLabel: {
    color: C.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  priceValue: {
    color: Brand.primary,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 5,
  },
  priceHint: {
    color: C.textSecondary,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },
  contactSection: {
    marginTop: Spacing.four,
  },
  contactTitle: {
    color: Brand.navy,
    fontSize: 18,
    fontWeight: '900',
  },
  contactDescription: {
    color: C.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Brand.primary,
    borderRadius: Radius.medium,
    paddingVertical: 17,
    marginTop: Spacing.three,
  },
  contactButtonText: {
    color: Brand.white,
    fontSize: 14,
    fontWeight: '900',
    flex: 1,
    textAlign: 'center',
  },
  disabledButton: {
    opacity: 0.65,
  },
  footer: {
    alignItems: 'center',
    marginTop: 30,
    gap: 10,
  },
  footerText: {
    color: C.textSecondary,
    fontSize: 10,
    textAlign: 'center',
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  stateIcon: {
    width: 82,
    height: 82,
    borderRadius: 26,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  notFoundTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: Brand.navy,
    marginBottom: 8,
    textAlign: 'center',
  },
  notFoundDescription: {
    color: C.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 22,
  },
  loadingText: {
    color: C.textSecondary,
    marginTop: 12,
    fontSize: 12,
  },
  primaryButton: {
    backgroundColor: Brand.primary,
    borderRadius: Radius.medium,
    paddingHorizontal: 26,
    paddingVertical: 14,
  },
  primaryButtonText: {
    color: Brand.white,
    fontWeight: '900',
    fontSize: 12,
  },
  secondaryButton: {
    marginTop: 12,
    padding: 12,
  },
  secondaryButtonText: {
    color: Brand.primary,
    fontWeight: '800',
    fontSize: 12,
  },
  pressed: {
    opacity: 0.75,
  },
});
