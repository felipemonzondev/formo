
import { useRef, useState } from 'react';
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
import { Stack, router } from 'expo-router';

import { useAuth } from '@/contexts/auth-context';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { createEvent, type EventInput } from '@/data/events-store';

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

export default function CreateEventScreen() {
  const { user, isGuest, loading: authLoading } = useAuth();

  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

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

  const isAuthenticated = Boolean(user?.id && !isGuest);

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

  function buildInput(
    status: 'draft' | 'published',
  ): EventInput | null {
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
      return null;
    }

    if (normalizedDescription.length > 3000) {
      Alert.alert(
        'Descripción demasiado larga',
        'La descripción no puede superar los 3000 caracteres.',
      );
      return null;
    }

    if (!normalizedCategory || normalizedCategory.length > 60) {
      Alert.alert('Categoría incorrecta', 'Seleccioná una categoría válida.');
      return null;
    }

    if (
      !normalizedLocation ||
      normalizedLocation.length > 150
    ) {
      Alert.alert(
        'Lugar incorrecto',
        'Ingresá un lugar de hasta 150 caracteres.',
      );
      return null;
    }

    if (!normalizedCity || normalizedCity.length > 100) {
      Alert.alert(
        'Ciudad incorrecta',
        'Ingresá una ciudad de hasta 100 caracteres.',
      );
      return null;
    }

    if (normalizedAddress.length > 200) {
      Alert.alert(
        'Dirección demasiado larga',
        'La dirección no puede superar los 200 caracteres.',
      );
      return null;
    }

    if (normalizedCover && !isValidHttpUrl(normalizedCover)) {
      Alert.alert(
        'Imagen incorrecta',
        'Ingresá una URL válida que comience con http:// o https://.',
      );
      return null;
    }

    const start = parseLocalDate(startsAt);
    const end = parseLocalDate(endsAt);

    if (!start || !end) {
      Alert.alert(
        'Fechas incorrectas',
        'Usá el formato AAAA-MM-DD HH:mm. Por ejemplo: 2026-12-25 18:30.',
      );
      return null;
    }

    if (new Date(end).getTime() <= new Date(start).getTime()) {
      Alert.alert(
        'Horario incorrecto',
        'La finalización debe ser posterior al inicio.',
      );
      return null;
    }

    if (
      status === 'published' &&
      new Date(start).getTime() <= Date.now()
    ) {
      Alert.alert(
        'Fecha de publicación incorrecta',
        'Para publicar un evento, la fecha de inicio debe ser futura. Si el evento ya comenzó, podés guardarlo como borrador.',
      );
      return null;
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
      return null;
    }

    if (
      parsedCapacity !== null &&
      (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0)
    ) {
      Alert.alert(
        'Capacidad incorrecta',
        'Ingresá un número entero mayor a cero o dejá el campo vacío.',
      );
      return null;
    }

    return {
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
  }

  async function handleSave(status: 'draft' | 'published') {
    if (authLoading || savingRef.current) return;

    if (!isAuthenticated) {
      Alert.alert(
        'Iniciá sesión',
        'Necesitás una cuenta para organizar y publicar eventos.',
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

    const input = buildInput(status);
    if (!input) return;

    savingRef.current = true;
    setSaving(true);

    try {
      const event = await createEvent(input);

      Alert.alert(
        status === 'published' ? 'Evento publicado' : 'Borrador guardado',
        status === 'published'
          ? 'Tu evento ya está disponible en FORMO.'
          : 'El evento quedó guardado y solo vos podés verlo.',
        [
          {
            text: 'Continuar',
            onPress: () =>
              router.replace({
                pathname: '/events/[id]' as never,
                params: { id: event.id },
              }),
          },
        ],
      );
    } catch (error) {
      Alert.alert(
        'No se pudo guardar',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al crear el evento.',
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (authLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={styles.loadingText}>Verificando tu cuenta...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Crear evento' }} />
        <Text style={styles.title}>Necesitás una cuenta</Text>
        <Text style={styles.subtitle}>
          Iniciá sesión o creá una cuenta para organizar eventos en FORMO.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/register')}
        >
          <Text style={styles.primaryButtonText}>Crear cuenta</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.secondaryButtonText}>Iniciar sesión</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: 'Crear evento', headerShown: true }} />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Publicá tu evento</Text>
        <Text style={styles.subtitle}>
          Compartí actividades, encuentros y propuestas de Formosa.
        </Text>

        {field('Título *', title, setTitle, 'Ej. Feria de emprendedores')}
        {field(
          'Descripción',
          description,
          setDescription,
          'Contá de qué se trata el evento.',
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
        {field('Lugar *', locationName, setLocationName, 'Ej. Paseo Costanero')}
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
          'Dejar vacío si no hay límite',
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

        <TouchableOpacity
          style={[styles.primaryButton, saving && styles.disabled]}
          onPress={() => handleSave('published')}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Publicar evento</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.secondaryButton, saving && styles.disabled]}
          onPress={() => handleSave('draft')}
          disabled={saving}
          activeOpacity={0.8}
        >
          <Text style={styles.secondaryButtonText}>Guardar como borrador</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  center: {
    flex: 1,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  loadingText: {
    color: C.textSecondary,
    marginTop: 12,
  },
  content: { padding: Spacing.four, paddingBottom: 48 },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: C.text,
    marginBottom: 8,
  },
  subtitle: {
    color: C.textSecondary,
    lineHeight: 21,
    marginBottom: 24,
    textAlign: 'center',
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
  chipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  chipText: { color: C.text, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
  primaryButton: {
    minHeight: 52,
    borderRadius: Radius.medium,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingHorizontal: 18,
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
    marginTop: 10,
    paddingHorizontal: 18,
  },
  secondaryButtonText: { color: C.primary, fontWeight: '700' },
  disabled: { opacity: 0.65 },
});
