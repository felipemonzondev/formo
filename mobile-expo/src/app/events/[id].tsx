
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/contexts/auth-context';
import {
  cancelEventRegistration,
  getEvent,
  isRegisteredForEvent,
  registerForEvent,
  type FormoEvent,
} from '@/data/events-store';

const COLORS = {
  primary: '#245BDB',
  navy: '#142B4A',
  turquoise: '#19B8B0',
  background: '#F4F7FC',
  white: '#FFFFFF',
  text: '#172B4D',
  muted: '#748198',
  border: '#E5EAF2',
  lightBlue: '#EDF3FF',
  success: '#168A68',
  danger: '#D94B4B',
};

function isValidDate(value: string): boolean {
  return Number.isFinite(new Date(value).getTime());
}

function formatDate(value: string): string {
  if (!isValidDate(value)) return 'Fecha no disponible';

  return new Date(value).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatTime(value: string): string {
  if (!isValidDate(value)) return '--:--';

  return new Date(value).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatPrice(event: FormoEvent): string {
  if (event.price <= 0) return 'Evento gratuito';

  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: event.currency,
    maximumFractionDigits: 2,
  }).format(event.price);
}

export default function EventDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const eventId = (
    Array.isArray(params.id) ? params.id[0] : params.id
  )?.trim();

  const {
    user,
    isGuest,
    loading: authLoading,
  } = useAuth();

  const [event, setEvent] = useState<FormoEvent | null>(null);
  const [registered, setRegistered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const requestIdRef = useRef(0);
  const processingRef = useRef(false);

  const loadEvent = useCallback(
    async (showLoader = false): Promise<boolean> => {
      if (authLoading) return false;

      const currentRequest = ++requestIdRef.current;

      if (showLoader) {
        setLoading(true);
      }

      setError('');

      if (!eventId) {
        setEvent(null);
        setRegistered(false);
        setError('No encontramos el evento solicitado.');
        setLoading(false);
        return false;
      }

      try {
        const result = await getEvent(eventId);

        if (currentRequest !== requestIdRef.current) {
          return false;
        }

        if (!result) {
          setEvent(null);
          setRegistered(false);
          setError('Este evento no existe o ya no está disponible.');
          return false;
        }

        setEvent(result);

        if (user?.id && !isGuest) {
          const registration = await isRegisteredForEvent(eventId);

          if (currentRequest !== requestIdRef.current) {
            return false;
          }

          setRegistered(registration);
        } else {
          setRegistered(false);
        }

        return true;
      } catch (err) {
        if (currentRequest !== requestIdRef.current) {
          return false;
        }

        setEvent(null);
        setRegistered(false);
        setError(
          err instanceof Error
            ? err.message
            : 'No pudimos cargar el evento.',
        );

        return false;
      } finally {
        if (currentRequest === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [eventId, user?.id, isGuest, authLoading],
  );

  useEffect(() => {
    if (authLoading) return;

    void loadEvent(true);

    return () => {
      requestIdRef.current += 1;
    };
  }, [authLoading, loadEvent]);

  const isOrganizer = Boolean(
    event && user?.id === event.organizerId && !isGuest,
  );

  const availablePlaces =
    event?.capacity === null || !event
      ? null
      : Math.max(0, event.capacity - event.participantCount);

  const isFull =
    availablePlaces !== null && availablePlaces <= 0;

  const hasValidSchedule = Boolean(
    event &&
      isValidDate(event.startsAt) &&
      isValidDate(event.endsAt) &&
      new Date(event.endsAt).getTime() >
        new Date(event.startsAt).getTime(),
  );

  const hasStarted = event
    ? !isValidDate(event.startsAt) ||
      new Date(event.startsAt).getTime() <= Date.now()
    : false;

  const canRegister =
    Boolean(event) &&
    event?.status === 'published' &&
    hasValidSchedule &&
    !hasStarted &&
    !isOrganizer &&
    !isFull;

  const setProcessingState = (value: boolean) => {
    processingRef.current = value;
    setProcessing(value);
  };

  const handleRegister = () => {
    if (processingRef.current || !eventId || !event) return;

    if (isGuest || !user) {
      Alert.alert(
        'Iniciá sesión',
        'Necesitás una cuenta para inscribirte a un evento.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Iniciar sesión',
            onPress: () => router.push('/login'),
          },
        ],
      );
      return;
    }

    Alert.alert(
      'Confirmar inscripción',
      `¿Querés inscribirte a "${event.title}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Inscribirme',
          onPress: async () => {
            if (processingRef.current) return;

            setProcessingState(true);

            try {
              await registerForEvent(eventId);

              const refreshed = await loadEvent(false);

              if (refreshed) {
                Alert.alert(
                  'Inscripción registrada',
                  'Ya estás inscripto en este evento.',
                );
              } else {
                Alert.alert(
                  'Inscripción procesada',
                  'La operación se completó, pero no pudimos actualizar los datos del evento. Volvé a cargar la pantalla.',
                );
              }
            } catch (err) {
              Alert.alert(
                'No se pudo completar',
                err instanceof Error
                  ? err.message
                  : 'Ocurrió un error al inscribirte.',
              );
            } finally {
              setProcessingState(false);
            }
          },
        },
      ],
    );
  };

  const handleCancelRegistration = () => {
    if (processingRef.current || !eventId) return;

    Alert.alert(
      'Cancelar inscripción',
      '¿Querés cancelar tu participación en este evento?',
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Cancelar inscripción',
          style: 'destructive',
          onPress: async () => {
            if (processingRef.current) return;

            setProcessingState(true);

            try {
              await cancelEventRegistration(eventId);

              const refreshed = await loadEvent(false);

              if (refreshed) {
                Alert.alert(
                  'Inscripción cancelada',
                  'Tu inscripción fue cancelada.',
                );
              } else {
                Alert.alert(
                  'Cancelación procesada',
                  'La operación se completó, pero no pudimos actualizar los datos del evento. Volvé a cargar la pantalla.',
                );
              }
            } catch (err) {
              Alert.alert(
                'No se pudo cancelar',
                err instanceof Error
                  ? err.message
                  : 'Ocurrió un error al cancelar.',
              );
            } finally {
              setProcessingState(false);
            }
          },
        },
      ],
    );
  };

  if (authLoading || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando evento...</Text>
      </View>
    );
  }

  if (!event || error) {
    return (
      <View style={styles.center}>
        <Ionicons
          name="calendar-outline"
          size={48}
          color={COLORS.muted}
        />
        <Text style={styles.errorTitle}>Evento no disponible</Text>
        <Text style={styles.errorText}>
          {error || 'No pudimos encontrar este evento.'}
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.primaryButtonText}>Volver</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => void loadEvent(true)}
        >
          <Text style={styles.retryButtonText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.imageContainer}>
          {event.coverUrl ? (
            <Image
              source={{ uri: event.coverUrl }}
              style={styles.coverImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.coverPlaceholder}>
              <Ionicons
                name="calendar-outline"
                size={64}
                color={COLORS.primary}
              />
              <Text style={styles.placeholderText}>EVENTOS FORMO</Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={22}
              color={COLORS.navy}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.topLine}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>
                {event.category}
              </Text>
            </View>

            <Text
              style={[
                styles.price,
                event.price <= 0 && styles.freePrice,
              ]}
            >
              {formatPrice(event)}
            </Text>
          </View>

          <Text style={styles.title}>{event.title}</Text>

          {event.status !== 'published' && (
            <View style={styles.statusNotice}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={COLORS.danger}
              />
              <Text style={styles.statusNoticeText}>
                {event.status === 'cancelled'
                  ? 'Este evento fue cancelado.'
                  : event.status === 'completed'
                    ? 'Este evento ya finalizó.'
                    : 'Este evento todavía no fue publicado.'}
              </Text>
            </View>
          )}

          <View style={styles.organizerRow}>
            <View style={styles.organizerIcon}>
              <Ionicons
                name="person-outline"
                size={20}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.organizerInfo}>
              <Text style={styles.smallLabel}>Organizado por</Text>
              <Text style={styles.organizerName}>
                {event.organizerName}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>
            Información del evento
          </Text>

          <InfoRow
            icon="calendar-outline"
            label="Fecha"
            value={formatDate(event.startsAt)}
          />

          <InfoRow
            icon="time-outline"
            label="Horario"
            value={`${formatTime(event.startsAt)} a ${formatTime(event.endsAt)}`}
          />

          <InfoRow
            icon="location-outline"
            label="Lugar"
            value={event.locationName}
          />

          {event.address.trim() !== '' && (
            <InfoRow
              icon="navigate-outline"
              label="Dirección"
              value={event.address}
            />
          )}

          <InfoRow
            icon="business-outline"
            label="Ciudad"
            value={event.city}
          />

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Descripción</Text>

          <Text style={styles.description}>
            {event.description.trim() ||
              'El organizador todavía no agregó una descripción.'}
          </Text>

          <View style={styles.capacityCard}>
            <View style={styles.capacityHeader}>
              <Text style={styles.capacityTitle}>Participantes</Text>
              <Text style={styles.capacityCount}>
                {event.participantCount}
                {event.capacity !== null
                  ? ` / ${event.capacity}`
                  : ''}
              </Text>
            </View>

            {event.capacity !== null && (
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${
                        event.capacity > 0
                          ? Math.min(
                              100,
                              (event.participantCount /
                                event.capacity) *
                                100,
                            )
                          : 0
                      }%`,
                    },
                  ]}
                />
              </View>
            )}

            <Text
              style={[
                styles.capacityDescription,
                isFull && styles.fullText,
              ]}
            >
              {event.capacity === null
                ? 'Inscripciones sin límite de capacidad.'
                : isFull
                  ? 'Se completaron los cupos disponibles.'
                  : `${availablePlaces} lugares disponibles.`}
            </Text>
          </View>

          {registered && (
            <View style={styles.registeredNotice}>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={COLORS.success}
              />
              <Text style={styles.registeredText}>
                Ya estás inscripto en este evento.
              </Text>
            </View>
          )}

          {isOrganizer && (
            <View style={styles.organizerNotice}>
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.organizerNoticeText}>
                Este es un evento que organizás.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomContainer}>
        {isOrganizer ? (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() =>
              router.push({
                pathname: '/events/edit/[id]' as never,
                params: { id: event.id },
              })
            }
          >
            <Ionicons
              name="create-outline"
              size={19}
              color={COLORS.white}
            />
            <Text style={styles.primaryButtonText}>
              Administrar evento
            </Text>
          </TouchableOpacity>
        ) : registered ? (
          <TouchableOpacity
            style={[
              styles.cancelButton,
              processing && styles.disabledButton,
            ]}
            disabled={processing}
            onPress={handleCancelRegistration}
          >
            {processing ? (
              <ActivityIndicator color={COLORS.danger} />
            ) : (
              <>
                <Ionicons
                  name="close-circle-outline"
                  size={19}
                  color={COLORS.danger}
                />
                <Text style={styles.cancelButtonText}>
                  Cancelar inscripción
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : canRegister ? (
          <TouchableOpacity
            style={[
              styles.primaryButton,
              processing && styles.disabledButton,
            ]}
            disabled={processing}
            onPress={handleRegister}
          >
            {processing ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color={COLORS.white}
                />
                <Text style={styles.primaryButtonText}>
                  Inscribirme
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.unavailableButton}>
            <Text style={styles.unavailableText}>
              {event.status !== 'published'
                ? 'Inscripciones no disponibles'
                : !hasValidSchedule
                  ? 'Fechas del evento no válidas'
                  : hasStarted
                    ? 'El evento ya comenzó'
                    : isFull
                      ? 'Cupos completos'
                      : 'Inscripción no disponible'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons
          name={icon}
          size={19}
          color={COLORS.primary}
        />
      </View>

      <View style={styles.infoContent}>
        <Text style={styles.smallLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 25,
  },
  imageContainer: {
    height: 260,
    position: 'relative',
    backgroundColor: COLORS.lightBlue,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  placeholderText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
  backButton: {
    position: 'absolute',
    top: 48,
    left: 18,
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 21,
    paddingTop: 20,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  categoryBadge: {
    backgroundColor: COLORS.lightBlue,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  categoryText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  price: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  freePrice: {
    color: COLORS.success,
  },
  title: {
    color: COLORS.navy,
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '800',
    marginBottom: 18,
  },
  organizerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  organizerIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  organizerInfo: {
    flex: 1,
  },
  smallLabel: {
    color: COLORS.muted,
    fontSize: 11,
    marginBottom: 3,
  },
  organizerName: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 18,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 12,
  },
  infoIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: COLORS.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: {
    flex: 1,
  },
  infoValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  description: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 23,
  },
  capacityCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginTop: 23,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  capacityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  capacityTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '800',
  },
  capacityCount: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    backgroundColor: COLORS.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.turquoise,
    borderRadius: 10,
  },
  capacityDescription: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 10,
  },
  fullText: {
    color: COLORS.danger,
  },
  registeredNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#EAF7F1',
    padding: 13,
    borderRadius: 12,
    marginTop: 16,
  },
  registeredText: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  organizerNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.lightBlue,
    padding: 13,
    borderRadius: 12,
    marginTop: 16,
  },
  organizerNoticeText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  statusNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF0F0',
    padding: 12,
    borderRadius: 12,
    marginBottom: 17,
  },
  statusNoticeText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  bottomContainer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 25,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  primaryButton: {
    minHeight: 52,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  cancelButton: {
    minHeight: 52,
    backgroundColor: '#FFF0F0',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F2CCCC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  cancelButtonText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '800',
  },
  unavailableButton: {
    minHeight: 52,
    backgroundColor: COLORS.border,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unavailableText: {
    color: COLORS.muted,
    fontSize: 14,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.6,
  },
  center: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 12,
  },
  errorTitle: {
    color: COLORS.navy,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 15,
  },
  errorText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  retryButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  retryButtonText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
});
