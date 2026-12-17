
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import {
  deleteService,
  getMyServices,
  updateService,
  type PublishedService,
} from '@/data/service-store';

const COLORS = {
  primary: '#6654D9',
  background: '#F7F7FC',
  white: '#FFFFFF',
  text: '#202033',
  muted: '#85859A',
  border: '#ECECF3',
  accent: '#F0EDFF',
  danger: '#D94C4C',
};

const CATEGORIES = [
  'Hogar',
  'Construcción',
  'Gastronomía',
  'Belleza',
  'Tecnología',
  'Transporte',
  'Educación',
  'Otros',
];

function getEmoji(category: string) {
  switch (category) {
    case 'Hogar':
      return '🏠';
    case 'Construcción':
      return '🧱';
    case 'Gastronomía':
      return '🍽️';
    case 'Belleza':
      return '💇';
    case 'Tecnología':
      return '💻';
    case 'Transporte':
      return '🚗';
    case 'Educación':
      return '📚';
    default:
      return '🛠️';
  }
}

type FormFieldProps = {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
  multiline?: boolean;
  keyboardType?: 'default' | 'phone-pad' | 'numeric';
};

function FormField({
  label,
  value,
  placeholder,
  onChangeText,
  multiline = false,
  keyboardType = 'default',
}: FormFieldProps) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.multilineInput]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        keyboardType={keyboardType}
      />
    </View>
  );
}

export default function EditServiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [service, setService] = useState<PublishedService | null>(null);
  const [name, setName] = useState('');
  const [profession, setProfession] = useState('');
  const [category, setCategory] = useState('Hogar');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [experience, setExperience] = useState('');
  const [availability, setAvailability] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadService() {
      try {
        const services = await getMyServices();
        const found = services.find((item) => item.id === id);

        if (!active) return;

        if (!found) {
          Alert.alert(
            'Publicación no encontrada',
            'No se encontró el servicio que querés editar.',
            [
              {
                text: 'Volver',
                onPress: () => router.replace('/my-services' as never),
              },
            ],
          );
          return;
        }

        setService(found);
        setName(found.name);
        setProfession(found.profession);
        setCategory(found.category);
        setLocation(found.location);
        setPrice(found.price);
        setDescription(found.description);
        setExperience(found.experience);
        setAvailability(found.availability);
      } catch {
        Alert.alert('Error', 'No se pudo cargar la publicación.');
      } finally {
        if (active) setLoading(false);
      }
    }

    if (id) {
      loadService();
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [id]);

  const handleSave = async () => {
    if (!id || !service) return;

    if (
      !name.trim() ||
      !profession.trim() ||
      !location.trim() ||
      !description.trim()
    ) {
      Alert.alert(
        'Campos incompletos',
        'Completá el nombre, el servicio, la ubicación y la descripción.',
      );
      return;
    }

    try {
      setSaving(true);

      await updateService(id, {
        name: name.trim(),
        profession: profession.trim(),
        category,
        location: location.trim(),
        price: price.trim() || 'Consultar precio',
        description: description.trim(),
        experience: experience.trim() || 'Experiencia no especificada',
        availability: availability.trim() || 'Consultar disponibilidad',
        emoji: getEmoji(category),
      });

      Alert.alert(
        'Cambios guardados',
        'Tu publicación fue actualizada correctamente.',
        [
          {
            text: 'Continuar',
            onPress: () => router.replace('/my-services' as never),
          },
        ],
      );
    } catch {
      Alert.alert('Error', 'No se pudieron guardar los cambios.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!service) return;

    Alert.alert(
      'Eliminar publicación',
      '¿Estás seguro de que querés eliminar este servicio? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteService(service.id);

              Alert.alert(
                'Publicación eliminada',
                'El servicio fue eliminado correctamente.',
                [
                  {
                    text: 'Aceptar',
                    onPress: () => router.replace('/my-services' as never),
                  },
                ],
              );
            } catch {
              Alert.alert('Error', 'No se pudo eliminar la publicación.');
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando publicación...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!service) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.center}>
          <Ionicons
            name="alert-circle-outline"
            size={42}
            color={COLORS.muted}
          />
          <Text style={styles.emptyTitle}>
            No encontramos esta publicación
          </Text>
          <Pressable
            style={styles.saveButton}
            onPress={() => router.replace('/my-services' as never)}
          >
            <Text style={styles.saveButtonText}>
              Volver a mis servicios
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.text} />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.title}>Editar servicio</Text>
            <Text style={styles.subtitle}>
              Actualizá los datos de tu publicación.
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <Ionicons
                name="create-outline"
                size={22}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.infoText}>
              <Text style={styles.infoTitle}>Tu publicación</Text>
              <Text style={styles.infoDescription}>
                Los cambios se guardarán en tu perfil y estarán disponibles
                en Explorar.
              </Text>
            </View>
          </View>

          <FormField
            label="Nombre del prestador"
            value={name}
            onChangeText={setName}
            placeholder="Tu nombre"
          />

          <FormField
            label="Nombre del servicio"
            value={profession}
            onChangeText={setProfession}
            placeholder="Ej. Electricista profesional"
          />

          <Text style={styles.label}>Categoría</Text>
          <View style={styles.categories}>
            {CATEGORIES.map((item) => (
              <Pressable
                key={item}
                style={[
                  styles.categoryButton,
                  category === item && styles.categoryButtonActive,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === item && styles.categoryTextActive,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          <FormField
            label="Ubicación"
            value={location}
            onChangeText={setLocation}
            placeholder="Ej. Formosa Capital"
          />

          <FormField
            label="Precio"
            value={price}
            onChangeText={setPrice}
            placeholder="Ej. Desde $5000 o consultar precio"
          />

          <FormField
            label="Descripción"
            value={description}
            onChangeText={setDescription}
            placeholder="Describí qué servicios ofrecés..."
            multiline
          />

          <FormField
            label="Experiencia"
            value={experience}
            onChangeText={setExperience}
            placeholder="Ej. 5 años de experiencia"
          />

          <FormField
            label="Disponibilidad"
            value={availability}
            onChangeText={setAvailability}
            placeholder="Ej. Lunes a viernes"
          />

          <Pressable
            style={[styles.saveButton, saving && styles.disabledButton]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color={COLORS.white}
                />
                <Text style={styles.saveButtonText}>Guardar cambios</Text>
              </>
            )}
          </Pressable>

          <Pressable
            style={styles.deleteFullButton}
            onPress={confirmDelete}
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color={COLORS.danger}
            />
            <Text style={styles.deleteFullButtonText}>
              Eliminar publicación
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 13,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    padding: 15,
    borderRadius: 15,
    marginBottom: 23,
  },
  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoText: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },
  infoDescription: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 17,
    marginTop: 4,
  },
  fieldContainer: {
    marginBottom: 17,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  input: {
    minHeight: 49,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    color: COLORS.text,
    fontSize: 13,
  },
  multilineInput: {
    minHeight: 115,
    paddingTop: 13,
    paddingBottom: 13,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 19,
  },
  categoryButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryButtonActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.primary,
  },
  categoryText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  categoryTextActive: {
    color: COLORS.primary,
  },
  saveButton: {
    minHeight: 52,
    backgroundColor: COLORS.primary,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '900',
  },
  deleteFullButton: {
    minHeight: 49,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#F2DADA',
    backgroundColor: '#FFF7F7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  deleteFullButtonText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
    gap: 13,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 12,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
});
