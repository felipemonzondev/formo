
import { useCallback, useEffect, useState } from 'react';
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

import type { Service } from '@/data/services';
import { getService } from '@/data/service-store';
import { startConversation } from '@/data/conversations';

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

export default function ServiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const serviceId = Array.isArray(id) ? id[0] : id;

  const [service, setService] = useState<Service | undefined>();
  const [loading, setLoading] = useState(true);

  const loadService = useCallback(async () => {
    if (!serviceId) {
      setService(undefined);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const result = await getService(serviceId);
      setService(result);
    } catch {
      setService(undefined);
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    loadService();
  }, [loadService]);

  const handleContact = async () => {
    if (!service) return;

    try {
      const conversation = await startConversation({
        id: service.id,
        name: service.name,
        profession: service.profession,
        emoji: service.emoji,
      });

      router.push({
        pathname: '/chat/[id]',
        params: { id: conversation.id },
      });
    } catch {
      Alert.alert(
        'Error',
        'No se pudo iniciar la conversación. Intentá nuevamente.',
      );
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFound}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>
            Cargando servicio...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!service) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundTitle}>
            Servicio no encontrado
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Volver</Text>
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
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Detalle del servicio</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.hero}>
          <View style={styles.heroAvatar}>
            <Text style={styles.heroEmoji}>{service.emoji}</Text>
          </View>

          {service.featured && (
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredBadgeText}>
                SERVICIO DESTACADO
              </Text>
            </View>
          )}

          <Text style={styles.profession}>{service.profession}</Text>
          <Text style={styles.providerName}>{service.name}</Text>

          <View style={styles.ratingBadge}>
            <Text style={styles.ratingText}>★ {service.rating}</Text>
            <Text style={styles.ratingLabel}>Valoración</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Sobre este servicio</Text>
          <Text style={styles.description}>
            {service.description}
          </Text>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Información</Text>

          <InfoRow
            icon="📍"
            label="Ubicación"
            value={service.location}
          />
          <InfoRow
            icon="🏷️"
            label="Categoría"
            value={service.category}
          />
          <InfoRow
            icon="🕒"
            label="Disponibilidad"
            value={service.availability}
          />
          <InfoRow
            icon="⭐"
            label="Experiencia"
            value={service.experience}
          />
        </View>

        <View style={styles.priceCard}>
          <Text style={styles.priceLabel}>Precio del servicio</Text>
          <Text style={styles.priceValue}>{service.price}</Text>
          <Text style={styles.priceHint}>
            Consultá directamente con el profesional.
          </Text>
        </View>

        <Pressable
          style={styles.contactButton}
          onPress={handleContact}
        >
          <Text style={styles.contactButtonText}>
            Enviar mensaje
          </Text>
        </Pressable>

        <Text style={styles.footerText}>
          FORMO · Conectando personas y servicios de nuestra ciudad.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <View style={styles.infoTextContainer}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backText: {
    color: COLORS.text,
    fontSize: 30,
    lineHeight: 34,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSpacer: {
    width: 40,
  },
  hero: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 24,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroAvatar: {
    width: 94,
    height: 94,
    borderRadius: 27,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  heroEmoji: {
    fontSize: 47,
  },
  featuredBadge: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 13,
  },
  featuredBadgeText: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  profession: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  providerName: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 7,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7E7',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 16,
    gap: 7,
  },
  ratingText: {
    color: '#B77B16',
    fontWeight: '900',
    fontSize: 13,
  },
  ratingLabel: {
    color: COLORS.muted,
    fontSize: 11,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 19,
    marginTop: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 14,
  },
  description: {
    fontSize: 13,
    lineHeight: 22,
    color: COLORS.muted,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  infoIcon: {
    fontSize: 20,
    width: 38,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    color: COLORS.muted,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '700',
  },
  priceCard: {
    backgroundColor: COLORS.accent,
    borderRadius: 18,
    padding: 19,
    marginTop: 16,
  },
  priceLabel: {
    color: COLORS.muted,
    fontSize: 12,
  },
  priceValue: {
    color: COLORS.primary,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 6,
  },
  priceHint: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 6,
  },
  contactButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 15,
    paddingVertical: 17,
    alignItems: 'center',
    marginTop: 20,
  },
  contactButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '900',
  },
  footerText: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 22,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 20,
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 12,
    fontSize: 13,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '800',
  },
});
