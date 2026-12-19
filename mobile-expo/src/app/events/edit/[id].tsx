
import { useEffect, useState } from 'react';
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

export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const event = await getEvent(id);

        if (!event) {
          throw new Error('No encontramos el evento solicitado.');
        }

        if (!active) return;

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
        Alert.alert(
          'Error',
          error instanceof Error
            ? error.message
            : 'No se pudo cargar el evento.',
          [{ text: 'Volver', onPress: () => router.back() }],
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    if (id) load();

    return () => {
      active = false;
    };
  }, [id]);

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
        />
      </View>
    );
  }

  async function handleSave() {
    const start = parseLocalDate(startsAt);
    const end = parseLocalDate(endsAt);

    if (!start || !end) {
      Alert.alert(
        'Fechas incorrectas',
        'Usá el formato AAAA-MM-DD HH:mm. Por ejemplo: 2026-12-25 18:30.',
      );
      return;
    }

    const parsedPrice = Number(price.replace(',', '.'));
    const parsedCapacity = capacity.trim() ? Number(capacity) : null;

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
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
      title,
      description,
      category,
      coverUrl: coverUrl.trim() || null,
      locationName,
      address,
      city,
      startsAt: start,
      endsAt: end,
      capacity: parsedCapacity,
      price: parsedPrice,
      currency,
      status,
    };

    try {
      setSaving(true);
      await updateEvent(id, input);

      Alert.alert('Cambios guardados', 'El evento fue actualizado.', [
        {
          text: 'Continuar',
          onPress: () =>
            router.replace({
              pathname: '/events/[id]' as never,
              params: { id },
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
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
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
        {field('Descripción', description, setDescription, 'Descripción', { multiline: true })}

        <View style={styles.field}>
          <Text style={styles.label}>Categoría</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item}
                onPress={() => setCategory(item)}
                style={[styles.chip, category === item && styles.chipActive]}
              >
                <Text style={[styles.chipText, category === item && styles.chipTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {field('URL de imagen de portada', coverUrl, setCoverUrl, 'https://...', { keyboardType: 'url', autoCapitalize: 'none' })}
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
        {field('Capacidad máxima', capacity, setCapacity, 'Sin límite', { keyboardType: 'numeric' })}
        {field('Precio', price, setPrice, '0', { keyboardType: 'numeric' })}

        <View style={styles.field}>
          <Text style={styles.label}>Moneda</Text>
          <View style={styles.chips}>
            {(['ARS', 'USD'] as const).map((item) => (
              <TouchableOpacity
                key={item}
                onPress={() => setCurrency(item)}
                style={[styles.chip, currency === item && styles.chipActive]}
              >
                <Text style={[styles.chipText, currency === item && styles.chipTextActive]}>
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
              onPress={() => setStatus(value)}
              style={[styles.statusOption, status === value && styles.statusOptionActive]}
            >
              <View style={[styles.radio, status === value && styles.radioActive]} />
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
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
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: { opacity: 0.65 },
});
