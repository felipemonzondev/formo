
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

import FormoLogo from '@/components/formo-logo';
import {
  Brand,
  Colors,
  Radius,
  Spacing,
} from '@/constants/theme';
import {
  deleteService,
  getMyServices,
  updateService,
  type PublishedService,
} from '@/data/service-store';

const C = Colors.light;

const CATEGORIES = [
  { name: 'Hogar', icon: 'home-outline' as const },
  { name: 'Construcción', icon: 'construct-outline' as const },
  { name: 'Gastronomía', icon: 'restaurant-outline' as const },
  { name: 'Belleza', icon: 'cut-outline' as const },
  { name: 'Tecnología', icon: 'laptop-outline' as const },
  { name: 'Transporte', icon: 'car-outline' as const },
  { name: 'Educación', icon: 'school-outline' as const },
  { name: 'Otros', icon: 'grid-outline' as const },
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
        placeholderTextColor={C.textSecondary}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        keyboardType={keyboardType}
        selectionColor={Brand.primary}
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
  const [deleting, setDeleting] = useState(false);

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
    if (!id || !service || saving) return;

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
    if (!service || deleting) return;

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
              setDeleting(true);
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
            } finally {
              setDeleting(false);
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
          <ActivityIndicator size="large" color={Brand.primary} />
          <Text style={styles.loadingText}>Cargando publicación...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!service) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.center}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="alert-circle-outline"
              size={34}
              color={Brand.primary}
            />
          </View>
          <Text style={styles.emptyTitle}>
            No encontramos esta publicación
          </Text>
          <Text style={styles.emptyDescription}>
            Es posible que el servicio haya sido eliminado.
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
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <Ionicons name="arrow-back" size={21} color={C.text} />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.title}>Editar servicio</Text>
            <Text style={styles.subtitle}>
              Administrá tu publicación
            </Text>
          </View>

          <FormoLogo size={35} showWordmark={false} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.heroCard}>
            <View style={styles.heroTop}>
              <View style={styles.heroIcon}>
                <Ionicons
                  name="create-outline"
                  size={25}
                  color={Brand.primary}
                />
              </View>
              <View style={styles.heroBadge}>
                <View style={styles.statusDot} />
                <Text style={styles.heroBadgeText}>Tu publicación</Text>
              </View>
            </View>

            <Text style={styles.heroTitle}>
              Mantené tu servicio actualizado
            </Text>
            <Text style={styles.heroDescription}>
              Una publicación completa ayuda a que más personas de Formosa
              encuentren lo que ofrecés.
            </Text>
          </View>

          <View style={styles.sectionHeader}>
            <View style={styles.sectionNumber}>
              <Text style={styles.sectionNumberText}>01</Text>
            </View>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Datos del prestador</Text>
              <Text style={styles.sectionDescription}>
                Información sobre vos.
              </Text>
            </View>
          </View>

          <View style={styles.formCard}>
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
          </View>

          <View style={styles.sectionHeader}>
            <View style={styles.sectionNumber}>
              <Text style={styles.sectionNumberText}>02</Text>
            </View>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Tu servicio</Text>
              <Text style={styles.sectionDescription}>
                Categoría y ubicación.
              </Text>
            </View>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.label}>Categoría</Text>

            <View style={styles.categories}>
              {CATEGORIES.map((item) => {
                const selected = category === item.name;

                return (
                  <Pressable
                    key={item.name}
                    style={[
                      styles.categoryButton,
                      selected && styles.categoryButtonActive,
                    ]}
                    onPress={() => setCategory(item.name)}
                  >
                    <Ionicons
                      name={item.icon}
                      size={19}
                      color={selected ? Brand.primary : C.textSecondary}
                    />
                    <Text
                      style={[
                        styles.categoryText,
                        selected && styles.categoryTextActive,
                      ]}
                    >
                      {item.name}
                    </Text>
                    {selected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={15}
                        color={Brand.primary}
                      />
                    )}
                  </Pressable>
                );
              })}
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
          </View>

          <View style={styles.sectionHeader}>
            <View style={styles.sectionNumber}>
              <Text style={styles.sectionNumberText}>03</Text>
            </View>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Información adicional</Text>
              <Text style={styles.sectionDescription}>
                Detalles para tus futuros clientes.
              </Text>
            </View>
          </View>

          <View style={styles.formCard}>
            <FormField
              label="Descripción"
              value={description}
              onChangeText={setDescription}
              placeholder="Describí qué servicios ofrecés y qué te diferencia..."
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
          </View>

          <View style={styles.tipCard}>
            <Ionicons
              name="bulb-outline"
              size={21}
              color={Brand.turquoise}
            />
            <Text style={styles.tipText}>
              Revisá que los datos estén actualizados para transmitir
              confianza y facilitar el contacto.
            </Text>
          </View>

          <Pressable
            style={[styles.saveButton, saving && styles.disabledButton]}
            onPress={handleSave}
            disabled={saving || deleting}
          >
            {saving ? (
              <ActivityIndicator color={Brand.white} />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={21}
                  color={Brand.white}
                />
                <Text style={styles.saveButtonText}>Guardar cambios</Text>
              </>
            )}
          </Pressable>

          <Pressable
            style={[
              styles.deleteButton,
              (saving || deleting) && styles.disabledButton,
            ]}
            onPress={confirmDelete}
            disabled={saving || deleting}
          >
            {deleting ? (
              <ActivityIndicator color={C.danger} />
            ) : (
              <>
                <Ionicons
                  name="trash-outline"
                  size={19}
                  color={C.danger}
                />
                <Text style={styles.deleteButtonText}>
                  Eliminar publicación
                </Text>
              </>
            )}
          </Pressable>

          <View style={styles.footer}>
            <FormoLogo size={25} />
            <Text style={styles.footerText}>
              Tu talento impulsa Formosa.
            </Text>
          </View>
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
    backgroundColor: C.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    backgroundColor: C.background,
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 21,
    fontWeight: '900',
    color: C.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 3,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: 8,
    paddingBottom: 45,
  },
  heroCard: {
    backgroundColor: Brand.navy,
    borderRadius: Radius.extraLarge,
    padding: 21,
    marginBottom: 28,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  heroIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.full,
    gap: 7,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Brand.turquoise,
  },
  heroBadgeText: {
    color: Brand.white,
    fontSize: 11,
    fontWeight: '700',
  },
  heroTitle: {
    color: Brand.white,
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  heroDescription: {
    color: '#C6D4E8',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
    gap: 12,
  },
  sectionNumber: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionNumberText: {
    color: Brand.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  sectionHeading: {
    flex: 1,
  },
  sectionTitle: {
    color: C.text,
    fontSize: 15,
    fontWeight: '900',
  },
  sectionDescription: {
    color: C.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  formCard: {
    backgroundColor: C.backgroundElement,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginBottom: 27,
  },
  fieldContainer: {
    marginBottom: 17,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: C.text,
    marginBottom: 8,
  },
  input: {
    minHeight: 49,
    backgroundColor: C.background,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    color: C.text,
    fontSize: 13,
  },
  multilineInput: {
    minHeight: 115,
    paddingTop: 13,
    paddingBottom: 13,
  },
  categories: {
    gap: 9,
    marginBottom: 20,
  },
  categoryButton: {
    minHeight: 47,
    paddingHorizontal: 12,
    borderRadius: Radius.medium,
    backgroundColor: C.background,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  categoryButtonActive: {
    backgroundColor: C.backgroundSelected,
    borderColor: Brand.primary,
  },
  categoryText: {
    color: C.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  categoryTextActive: {
    color: Brand.primary,
    fontWeight: '900',
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 15,
    borderRadius: Radius.large,
    backgroundColor: '#E8F8F6',
    marginBottom: 17,
  },
  tipText: {
    flex: 1,
    color: '#286E6B',
    fontSize: 11,
    lineHeight: 18,
  },
  saveButton: {
    minHeight: 54,
    backgroundColor: Brand.primary,
    borderRadius: Radius.medium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.55,
  },
  saveButtonText: {
    color: Brand.white,
    fontSize: 13,
    fontWeight: '900',
  },
  deleteButton: {
    minHeight: 51,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: '#F0D5D5',
    backgroundColor: '#FFF7F7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 12,
  },
  deleteButtonText: {
    color: C.danger,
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
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 23,
    backgroundColor: C.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: C.textSecondary,
    fontSize: 12,
  },
  emptyTitle: {
    color: C.text,
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
  },
  emptyDescription: {
    color: C.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    gap: 8,
    marginTop: 30,
  },
  footerText: {
    color: C.textSecondary,
    fontSize: 11,
  },
});

