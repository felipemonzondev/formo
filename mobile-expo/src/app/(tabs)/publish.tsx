
import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import FormoLogo from '@/components/formo-logo';
import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import { createService } from '@/data/service-store';

const PROFILE_STORAGE_KEY = '@formo/user_profile';
const COLORS = Colors.light;

const categories = [
  { id: 'Hogar', icon: 'home-outline' },
  { id: 'Construcción', icon: 'construct-outline' },
  { id: 'Gastronomía', icon: 'restaurant-outline' },
  { id: 'Belleza', icon: 'cut-outline' },
  { id: 'Tecnología', icon: 'laptop-outline' },
  { id: 'Transporte', icon: 'car-outline' },
  { id: 'Educación', icon: 'book-outline' },
  { id: 'Otros', icon: 'grid-outline' },
] as const;

type StoredProfile = {
  name?: string;
  location?: string;
};

export default function PublishScreen() {
  const [name, setName] = useState('');
  const [profession, setProfession] = useState('');
  const [category, setCategory] = useState('Hogar');
  const [location, setLocation] = useState('Formosa Capital');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [experience, setExperience] = useState('');
  const [availability, setAvailability] = useState('');
  const [loading, setLoading] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);

      if (stored) {
        const profile = JSON.parse(stored) as StoredProfile;

        if (profile.name?.trim()) {
          setName(profile.name.trim());
        }

        if (profile.location?.trim()) {
          setLocation(profile.location.trim());
        }
      }
    } catch {
      Alert.alert(
        'Aviso',
        'No pudimos recuperar tus datos del perfil. Podés completarlos manualmente.',
      );
    } finally {
      setProfileLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handlePublish = async () => {
    if (loading) return;

    if (!name.trim()) {
      Alert.alert('Nombre requerido', 'Ingresá tu nombre y apellido.');
      return;
    }

    if (!profession.trim()) {
      Alert.alert('Servicio requerido', 'Indicá qué servicio ofrecés.');
      return;
    }

    if (!location.trim()) {
      Alert.alert(
        'Ubicación requerida',
        'Ingresá tu ubicación para que puedan encontrarte.',
      );
      return;
    }

    if (!description.trim()) {
      Alert.alert(
        'Descripción requerida',
        'Contá qué trabajos realizás y qué ofrecés.',
      );
      return;
    }

    if (description.trim().length < 10) {
      Alert.alert(
        'Descripción muy corta',
        'Escribí una descripción de al menos 10 caracteres.',
      );
      return;
    }

    try {
      setLoading(true);

      const selectedCategory = categories.find(
        (item) => item.id === category,
      );

      await createService({
        name: name.trim(),
        profession: profession.trim(),
        category,
        location: location.trim(),
        price: price.trim() || 'Consultar precio',
        emoji: selectedCategory?.icon || 'grid-outline',
        description: description.trim(),
        experience: experience.trim() || 'Experiencia no especificada',
        availability:
          availability.trim() || 'Consultar disponibilidad',
      });

      Alert.alert(
        '¡Publicación creada!',
        'Tu servicio ya está guardado y disponible en Explorar.',
        [
          {
            text: 'Ver servicios',
            onPress: () => router.replace('/explore'),
          },
        ],
      );
    } catch {
      Alert.alert(
        'Error al publicar',
        'No se pudo guardar tu publicación. Intentá nuevamente.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <FormoLogo size={38} />
            <View style={styles.headerBadge}>
              <Ionicons
                name="add-circle-outline"
                size={15}
                color={COLORS.primary}
              />
              <Text style={styles.headerBadgeText}>NUEVA PUBLICACIÓN</Text>
            </View>
          </View>

          <View style={styles.hero}>
            <Text style={styles.eyebrow}>CRECÉ CON FORMO</Text>
            <Text style={styles.title}>Publicá tu servicio</Text>
            <Text style={styles.subtitle}>
              Mostrá lo que sabés hacer y conectá con personas que necesitan
              tus servicios en Formosa.
            </Text>
          </View>

          <View style={styles.progressCard}>
            <View style={styles.progressIcon}>
              <Ionicons
                name="rocket-outline"
                size={22}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.progressText}>
              <Text style={styles.progressTitle}>Tu próximo cliente empieza acá</Text>
              <Text style={styles.progressDescription}>
                Completá tus datos para crear una publicación clara y atractiva.
              </Text>
            </View>
          </View>

          <View style={styles.formCard}>
            <SectionHeading
              number="01"
              title="Sobre vos"
              subtitle="Identificá quién ofrece el servicio."
            />

            {profileLoaded && name.trim().length > 0 && (
              <View style={styles.profileNotice}>
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={Brand.turquoise}
                />
                <Text style={styles.profileNoticeText}>
                  Datos recuperados de tu perfil. Podés modificarlos.
                </Text>
              </View>
            )}

            <FormField
              label="Nombre y apellido"
              placeholder="Ej. Juan Pérez"
              value={name}
              onChangeText={setName}
              maxLength={60}
              icon="person-outline"
            />

            <Divider />

            <SectionHeading
              number="02"
              title="Tu servicio"
              subtitle="Contanos qué hacés y en qué categoría."
            />

            <FormField
              label="Nombre del servicio"
              placeholder="Ej. Electricista profesional"
              value={profession}
              onChangeText={setProfession}
              maxLength={80}
              icon="briefcase-outline"
            />

            <Text style={styles.fieldLabel}>Categoría</Text>
            <View style={styles.categories}>
              {categories.map((item) => {
                const selected = category === item.id;

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setCategory(item.id)}
                    disabled={loading}
                    style={[
                      styles.categoryButton,
                      selected && styles.categoryButtonSelected,
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={22}
                      color={selected ? COLORS.primary : COLORS.textSecondary}
                    />
                    <Text
                      style={[
                        styles.categoryText,
                        selected && styles.categoryTextSelected,
                      ]}
                    >
                      {item.id}
                    </Text>
                    {selected && (
                      <View style={styles.categoryCheck}>
                        <Ionicons
                          name="checkmark"
                          size={11}
                          color={Brand.white}
                        />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <FormField
              label="Ubicación"
              placeholder="Ej. Formosa Capital"
              value={location}
              onChangeText={setLocation}
              maxLength={80}
              icon="location-outline"
            />

            <FormField
              label="Precio"
              placeholder="Ej. Desde $10.000 o consultar"
              value={price}
              onChangeText={setPrice}
              maxLength={60}
              icon="cash-outline"
            />

            <Text style={styles.fieldLabel}>Descripción del servicio</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describí qué trabajos realizás, qué ofrecés y por qué deberían contratarte..."
              placeholderTextColor={COLORS.textSecondary}
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
              maxLength={600}
              editable={!loading}
            />

            <Text style={styles.characterCount}>
              {description.length}/600 caracteres
            </Text>

            <Divider />

            <SectionHeading
              number="03"
              title="Información adicional"
              subtitle="Agregá detalles que ayuden a elegirte."
            />

            <FormField
              label="Experiencia"
              placeholder="Ej. 5 años de experiencia"
              value={experience}
              onChangeText={setExperience}
              maxLength={100}
              icon="ribbon-outline"
            />

            <FormField
              label="Disponibilidad"
              placeholder="Ej. Lunes a viernes, con turno previo"
              value={availability}
              onChangeText={setAvailability}
              maxLength={100}
              icon="calendar-outline"
            />
          </View>

          <View style={styles.notice}>
            <Ionicons
              name="information-circle-outline"
              size={22}
              color={COLORS.primary}
            />
            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>Información importante</Text>
              <Text style={styles.noticeText}>
                Tu publicación se guarda en este dispositivo y aparece en
                Explorar. Actualmente todavía no se sincroniza con otros
                usuarios.
              </Text>
            </View>
          </View>

          <Pressable
            style={[
              styles.publishButton,
              loading && styles.publishButtonDisabled,
            ]}
            onPress={handlePublish}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={Brand.white} />
            ) : (
              <Ionicons
                name="paper-plane-outline"
                size={19}
                color={Brand.white}
              />
            )}
            <Text style={styles.publishButtonText}>
              {loading ? 'Publicando...' : 'Publicar mi servicio'}
            </Text>
          </Pressable>

          <Text style={styles.footer}>
            FORMO · Conectamos talentos. Impulsamos Formosa.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SectionHeading({
  number,
  title,
  subtitle,
}: {
  number: string;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionNumber}>
        <Text style={styles.sectionNumberText}>{number}</Text>
      </View>
      <View style={styles.sectionHeadingText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function FormField({
  label,
  placeholder,
  value,
  onChangeText,
  maxLength = 100,
  icon,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  maxLength?: number;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputContainer}>
        <Ionicons
          name={icon}
          size={18}
          color={COLORS.textSecondary}
        />
        <TextInput
          style={styles.inputInline}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSecondary}
          value={value}
          onChangeText={onChangeText}
          autoCapitalize="sentences"
          maxLength={maxLength}
          editable
        />
      </View>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: 45,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.backgroundSelected,
    borderRadius: Radius.full,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  headerBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  hero: {
    marginBottom: 22,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
    color: Brand.turquoise,
    marginBottom: 9,
  },
  title: {
    fontSize: 29,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginTop: 9,
  },
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: COLORS.backgroundSelected,
    borderRadius: Radius.large,
    padding: 16,
    marginBottom: 20,
  },
  progressIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: Brand.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressText: {
    flex: 1,
  },
  progressTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  progressDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  formCard: {
    backgroundColor: Brand.white,
    borderRadius: Radius.extraLarge,
    padding: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 7,
    marginBottom: 21,
  },
  sectionNumber: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionNumberText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  sectionHeadingText: {
    flex: 1,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  sectionSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  profileNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E9F8F5',
    borderRadius: Radius.medium,
    padding: 12,
    marginBottom: 17,
  },
  profileNoticeText: {
    color: COLORS.text,
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
  field: {
    marginBottom: 18,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 9,
  },
  inputContainer: {
    minHeight: 51,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
  },
  inputInline: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    paddingVertical: 12,
  },
  input: {
    minHeight: 51,
    backgroundColor: COLORS.background,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    fontSize: 13,
    color: COLORS.text,
  },
  textArea: {
    height: 125,
    paddingTop: 13,
  },
  characterCount: {
    textAlign: 'right',
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: 18,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 20,
  },
  categoryButton: {
    width: '31%',
    minHeight: 83,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    paddingHorizontal: 5,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    position: 'relative',
  },
  categoryButtonSelected: {
    backgroundColor: COLORS.backgroundSelected,
    borderColor: COLORS.primary,
  },
  categoryText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '700',
    textAlign: 'center',
  },
  categoryTextSelected: {
    color: COLORS.primary,
    fontWeight: '900',
  },
  categoryCheck: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 23,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: COLORS.backgroundSelected,
    borderRadius: Radius.large,
    padding: 15,
    marginTop: 17,
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 5,
  },
  noticeText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 17,
  },
  publishButton: {
    minHeight: 56,
    backgroundColor: COLORS.primary,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 21,
  },
  publishButtonDisabled: {
    opacity: 0.6,
  },
  publishButtonText: {
    color: Brand.white,
    fontSize: 14,
    fontWeight: '900',
  },
  footer: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 23,
  },
});
