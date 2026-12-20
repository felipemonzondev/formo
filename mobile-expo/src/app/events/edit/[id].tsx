
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useAuth } from '@/contexts/auth-context';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  getEvent,
  updateEvent,
  type EventInput,
  type EventStatus,
} from '@/data/events-store';

const C = Colors.light;

const CATEGORIES = [
  'General',
  'Música',
  'Deportes',
  'Cultura',
  'Gastronomía',
  'Educación',
  'Emprendimientos',
  'Comunidad',
];

function toLocalInput(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const pad = (number: number) => String(number).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseLocalDate(value: string): string | null {
  const match = value.trim().match(
    /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})$/,
  );

  if (!match) return null;

  const [, year, month, day, hour, minute] = match;
  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
  );

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day) ||
    date.getHours() !== Number(hour) ||
    date.getMinutes() !== Number(minute)
  ) {
    return null;
  }

  return date.toISOString();
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function EditEventScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const eventId = (
    Array.isArray(params.id) ? params.id[0] : params.id
  )?.trim();

  const { user, isGuest, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  const savingRef = useRef(false);
  const requestRef = useRef(0);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('General');
  const [coverUrl, setCoverUrl] = useState('');
  const [locationName, setLocationName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Formosa');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [capacity, setCapacity] = useState('');
  const [price, setPrice] = useState('0');
  const [currency, setCurrency] = useState<'ARS' | 'USD'>('ARS');
  const [status, setStatus] = useState<EventStatus>('draft');

  const isAuthenticated = Boolean(user?.id && !isGuest);

  const loadEvent = useCallback(async () => {
    if (authLoading) return;

    const requestId = ++requestRef.current;

    setLoading(true);
    setLoadError('');

    if (!isAuthenticated) {
      setLoadError('Necesitás iniciar sesión para editar un evento.');
      setLoading(false);
      return;
    }

    if (!eventId) {
      setLoadError('No encontramos el evento solicitado.');
      setLoading(false);
      return;
    }

    try {
      const event = await getEvent(eventId);

      if (requestId !== requestRef.current) return;

      if (!event) {
        throw new Error('No encontramos el evento solicitado.');
      }

      if (event.organizerId !== user?.id) {
        throw new Error('Solo el organizador puede editar este evento.');
      }

      setTitle(event.title);
      setDescription(event.description);
      setCategory(event.category);
      setCoverUrl(event.coverUrl || '');
      setLocationName(event.locationName);
      setAddress(event.address);
      setCity(event.city);
      setStartsAt(toLocalInput(event.startsAt));
      setEndsAt(toLocalInput(event.endsAt));
      setCapacity(
        event.capacity === null ? '' : String(event.capacity),
      );
      setPrice(String(event.price));
      setCurrency(event.currency);
      setStatus(event.status);
    } catch (error) {
      if (requestId !== requestRef.current) return;

      setLoadError(
        error instanceof Error
          ? error.message
          : 'No se pudo cargar el evento.',
      );
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, [authLoading, eventId, isAuthenticated, user?.id]);

  useEffect(() => {
    if (authLoading) return;

    void loadEvent();

    return () => {
      requestRef.current += 1;
    };
  }, [authLoading, loadEvent]);

  function field(
    label: string,
    value: string,
    setter: (value: string) => void,
    placeholder: string,
    options?: {
      multiline?: boolean;
      keyboardType?: 'default' | 'numeric' | 'url';
      autoCapitalize?: 'none' | 'sentences';
    },
  ) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          value={value}
          onChangeText={setter}
          placeholder={placeholder}
          placeholderTextColor={C.textSecondary}
          multiline={options?.multiline}
          keyboardType={options?.keyboardType || 'default'}
          autoCapitalize={options?.autoCapitalize || 'sentences'}
          textAlignVertical={options?.multiline ? 'top' : 'center'}
          style={[styles.input, options?.multiline && styles.multiline]}
          editable={!saving}
        />
      </View>
    );
  }

  async function handleSave() {
    if (savingRef.current || !eventId || !isAuthenticated) return;

    const normalizedTitle = title.trim();
    const normalizedDescription = description.trim();
    const normalizedCategory = category.trim();
    const normalizedLocation = locationName.trim();
    const normalizedAddress = address.trim();
    const normalizedCity = city.trim();
    const normalizedCover = coverUrl.trim();

    if (
      normalizedTitle.length < 3 ||
      normalizedTitle.length > 120
    ) {
      Alert.alert(
        'Título incorrecto',
        'El título debe tener entre 3 y 120 caracteres.',
      );
      return;
    }

    if (normalizedDescription.length > 3000) {
      Alert.alert(
        'Descripción demasiado larga',
        'La descripción no puede superar los 3000 caracteres.',
      );
      return;
    }

    if (!normalizedCategory || normalizedCategory.length > 60) {
      Alert.alert('Categoría incorrecta', 'Seleccioná una categoría válida.');
      return;
    }

    if (
      !normalizedLocation ||
      normalizedLocation.length > 150
    ) {
      Alert.alert(
        'Lugar incorrecto',
        'Ingresá un lugar de hasta 150 caracteres.',
      );
      return;
    }

    if (!normalizedCity || normalizedCity.length > 100) {
      Alert.alert(
        'Ciudad incorrecta',
        'Ingresá una ciudad de hasta 100 caracteres.',
      );
      return;
    }

    if (normalizedAddress.length > 200) {
      Alert.alert(
        'Dirección demasiado larga',
        'La dirección no puede superar los 200 caracteres.',
      );
      return;
    }

    if (normalizedCover && !isValidHttpUrl(normalizedCover)) {
      Alert.alert(
        'Imagen incorrecta',
        'Ingresá una URL válida que comience con http:// o https://.',
      );
      return;
    }

    const start = parseLocalDate(startsAt);
    const end = parseLocalDate(endsAt);

    if (!start || !end) {
      Alert.alert(
        'Fechas incorrectas',
        'Usá el formato AAAA-MM-DD HH:mm. Por ejemplo: 2026-12-25 18:30.',
      );
      return;
    }

    if (new Date(end).getTime() <= new Date(start).getTime()) {
      Alert.alert(
        'Horario incorrecto',
        'La finalización debe ser posterior al inicio.',
      );
      return;
    }

    if (
      status === 'published' &&
      new Date(start).getTime() <= Date.now()
    ) {
      Alert.alert(
        'Fecha de publicación incorrecta',
        'La fecha de inicio debe ser futura para mantener el evento publicado.',
      );
      return;
    }

    const normalizedPrice = price.trim().replace(',', '.');
    const parsedPrice = Number(normalizedPrice);
    const parsedCapacity = capacity.trim()
      ? Number(capacity.trim())
      : null;

    if (
      !normalizedPrice ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0
    ) {
      Alert.alert('Precio incorrecto', 'Ingresá un precio válido.');
      return;
    }

    if (
      parsedCapacity !== null &&
      (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0)
    ) {
      Alert.alert(
        'Capacidad incorrecta',
        'Ingresá un número entero mayor a cero o dejá el campo vacío.',
      );
      return;
    }

    const input: EventInput = {
      title: normalizedTitle,
      description: normalizedDescription,
      category: normalizedCategory,
      coverUrl: normalizedCover || null,
      locationName: normalizedLocation,
      address: normalizedAddress,
      city: normalizedCity,
      startsAt: start,
      endsAt: end,
      capacity: parsedCapacity,
      price: parsedPrice,
      currency,
      status,
    };

    savingRef.current = true;
    setSaving(true);

    try {
      await updateEvent(eventId, input);

      Alert.alert('Cambios guardados', 'El evento fue actualizado.', [
        {
          text: 'Continuar',
          onPress: () =>
            router.replace({
              pathname: '/events/[id]' as never,
              params: { id: eventId },
            }),
        },
      ]);
    } catch (error) {
      Alert.alert(
        'No se pudo guardar',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al actualizar el evento.',
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (authLoading || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={styles.loadingText}>Cargando evento...</Text>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Editar evento' }} />
        <Text style={styles.errorTitle}>No se puede editar el evento</Text>
        <Text style={styles.errorText}>{loadError}</Text>

        {!isAuthenticated && (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.primaryButtonText}>Iniciar sesión</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.secondaryButtonText}>Volver</Text>
        </TouchableOpacity>

        {isAuthenticated && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => void loadEvent()}
          >
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: 'Editar evento', headerShown: true }} />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Editar evento</Text>

        {field('Título *', title, setTitle, 'Título del evento')}
        {field(
          'Descripción',
          description,
          setDescription,
          'Descripción',
          { multiline: true },
        )}

        <View style={styles.field}>
          <Text style={styles.label}>Categoría</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item}
                disabled={saving}
                onPress={() => setCategory(item)}
                style={[
                  styles.chip,
                  category === item && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    category === item && styles.chipTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {field(
          'URL de imagen de portada',
          coverUrl,
          setCoverUrl,
          'https://...',
          { keyboardType: 'url', autoCapitalize: 'none' },
        )}
        {field('Lugar *', locationName, setLocationName, 'Nombre del lugar')}
        {field('Dirección', address, setAddress, 'Calle y número')}
        {field('Ciudad *', city, setCity, 'Formosa')}

        <Text style={styles.sectionTitle}>Fecha y horario</Text>
        <Text style={styles.hint}>
          Formato: AAAA-MM-DD HH:mm. Ejemplo: 2026-12-25 18:30.
        </Text>
        {field('Inicio *', startsAt, setStartsAt, '2026-12-25 18:30')}
        {field('Finalización *', endsAt, setEndsAt, '2026-12-25 22:00')}

        <Text style={styles.sectionTitle}>Inscripción y precio</Text>
        {field(
          'Capacidad máxima',
          capacity,
          setCapacity,
          'Sin límite',
          { keyboardType: 'numeric' },
        )}
        {field('Precio', price, setPrice, '0', { keyboardType: 'numeric' })}

        <View style={styles.field}>
          <Text style={styles.label}>Moneda</Text>
          <View style={styles.chips}>
            {(['ARS', 'USD'] as const).map((item) => (
              <TouchableOpacity
                key={item}
                disabled={saving}
                onPress={() => setCurrency(item)}
                style={[
                  styles.chip,
                  currency === item && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    currency === item && styles.chipTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.hint}>
            El precio es informativo. FORMO todavía no procesa pagos.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Estado del evento</Text>
        <View style={styles.statusList}>
          {([
            ['draft', 'Borrador'],
            ['published', 'Publicado'],
            ['cancelled', 'Cancelado'],
            ['completed', 'Finalizado'],
          ] as [EventStatus, string][]).map(([value, label]) => (
            <TouchableOpacity
              key={value}
              disabled={saving}
              onPress={() => setStatus(value)}
              style={[
                styles.statusOption,
                status === value && styles.statusOptionActive,
              ]}
            >
              <View
                style={[
                  styles.radio,
                  status === value && styles.radioActive,
                ]}
              />
              <Text style={styles.statusText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, saving && styles.disabled]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Guardar cambios</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: C.background,
  },
  loadingText: {
    color: C.textSecondary,
    marginTop: 12,
  },
  errorTitle: {
    color: C.text,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
  },
  errorText: {
    color: C.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 20,
  },
  content: { padding: Spacing.four, paddingBottom: 48 },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: C.text,
    marginBottom: 24,
  },
  field: { marginBottom: 18 },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
    marginBottom: 7,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundElement,
    paddingHorizontal: 14,
    color: C.text,
    fontSize: 15,
  },
  multiline: { minHeight: 105, paddingTop: 12 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
    marginTop: 12,
    marginBottom: 10,
  },
  hint: {
    color: C.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: C.backgroundElement,
  },
  chipActive: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { color: C.text, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
  statusList: { gap: 10, marginBottom: 18 },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundElement,
  },
  statusOptionActive: { borderColor: C.primary },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.textSecondary,
    marginRight: 10,
  },
  radioActive: {
    borderWidth: 5,
    borderColor: C.primary,
  },
  statusText: { color: C.text, fontWeight: '600' },
  primaryButton: {
    minHeight: 52,
    borderRadius: Radius.medium,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingHorizontal: 20,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 48,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginTop: 10,
  },
  secondaryButtonText: {
    color: C.primary,
    fontWeight: '700',
  },
  retryButton: {
    padding: 14,
  },
  retryButtonText: {
    color: C.primary,
    fontWeight: '700',
  },
  disabled: { opacity: 0.65 },
});
