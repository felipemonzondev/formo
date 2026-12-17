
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

import { createService } from '@/data/service-store';

const PROFILE_STORAGE_KEY = '@formo/user_profile';

const COLORS = {
  primary: '#6654D9',
  background: '#F7F7FC',
  white: '#FFFFFF',
  text: '#202033',
  muted: '#85859A',
  border: '#ECECF3',
  accent: '#F0EDFF',
  green: '#229B68',
  red: '#D94B4B',
};

const categories = [
  { id: 'Hogar', icon: '🏠' },
  { id: 'Construcción', icon: '🧱' },
  { id: 'Gastronomía', icon: '🍔' },
  { id: 'Belleza', icon: '✂️' },
  { id: 'Tecnología', icon: '💻' },
  { id: 'Transporte', icon: '🚗' },
  { id: 'Educación', icon: '📚' },
  { id: 'Otros', icon: '✨' },
];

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
      Alert.alert(
        'Nombre requerido',
        'Ingresá tu nombre y apellido.',
      );
      return;
    }

    if (!profession.trim()) {
      Alert.alert(
        'Servicio requerido',
        'Indicá qué servicio ofrecés.',
      );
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
        emoji: selectedCategory?.icon || '✨',
        description: description.trim(),
        experience: experience.trim() || 'Experiencia no especificada',
        availability: availability.trim() || 'Consultar disponibilidad',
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
        'No se pudo guardar tu publicación. Revisá tu conexión o espacio disponible e intentá nuevamente.',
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
            <Text style={styles.logo}>
              FORMO<Text style={styles.logoDot}>.</Text>
            </Text>

            <Text style={styles.subtitle}>
              Tu talento también tiene un lugar.
            </Text>
          </View>

          <View style={styles.intro}>
            <Text style={styles.title}>Publicá tu servicio</Text>

            <Text style={styles.description}>
              Contale a Formosa qué hacés y cómo pueden contratarte.
            </Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>
              Información del profesional
            </Text>

            {profileLoaded && name.trim().length > 0 && (
              <View style={styles.profileNotice}>
                <Text style={styles.profileNoticeText}>
                  Tus datos se completaron desde Mi perfil. Podés modificarlos.
                </Text>
              </View>
            )}

            <FormField
              label="Tu nombre y apellido *"
              placeholder="Ej. Juan Pérez"
              value={name}
              onChangeText={setName}
              maxLength={60}
            />

            <Text style={styles.sectionTitle}>
              Información del servicio
            </Text>

            <FormField
              label="¿Qué servicio ofrecés? *"
              placeholder="Ej. Electricista profesional"
              value={profession}
              onChangeText={setProfession}
              maxLength={80}
            />

            <Text style={styles.fieldLabel}>Categoría *</Text>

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
                    <Text style={styles.categoryIcon}>{item.icon}</Text>

                    <Text
                      style={[
                        styles.categoryText,
                        selected && styles.categoryTextSelected,
                      ]}
                    >
                      {item.id}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <FormField
              label="Ubicación *"
              placeholder="Ej. Formosa Capital"
              value={location}
              onChangeText={setLocation}
              maxLength={80}
            />

            <FormField
              label="Precio"
              placeholder="Ej. Desde $10.000 o consultar"
              value={price}
              onChangeText={setPrice}
              maxLength={60}
            />

            <Text style={styles.fieldLabel}>Descripción *</Text>

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describí qué trabajos realizás, qué ofrecés y por qué deberían contratarte..."
              placeholderTextColor={COLORS.muted}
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

            <Text style={styles.sectionTitle}>
              Información adicional
            </Text>

            <FormField
              label="Experiencia"
              placeholder="Ej. 5 años de experiencia"
              value={experience}
              onChangeText={setExperience}
              maxLength={100}
            />

            <FormField
              label="Disponibilidad"
              placeholder="Ej. Lunes a viernes, con turno previo"
              value={availability}
              onChangeText={setAvailability}
              maxLength={100}
            />
          </View>

          <View style={styles.notice}>
            <Text style={styles.noticeIcon}>ℹ️</Text>

            <Text style={styles.noticeText}>
              Tu publicación se guardará en este dispositivo y aparecerá
              en la sección Explorar. Actualmente, las publicaciones
              todavía no se sincronizan con otros usuarios.
            </Text>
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
              <>
                <ActivityIndicator color={COLORS.white} />

                <Text style={styles.publishButtonText}>
                  Publicando...
                </Text>
              </>
            ) : (
              <Text style={styles.publishButtonText}>
                Publicar servicio
              </Text>
            )}
          </Pressable>

          <Text style={styles.footer}>
            FORMO · Impulsando el talento local.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function FormField({
  label,
  placeholder,
  value,
  onChangeText,
  maxLength = 100,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  maxLength?: number;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="sentences"
        maxLength={maxLength}
      />
    </View>
  );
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 45,
  },
  header: {
    marginBottom: 27,
  },
  logo: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -1.5,
  },
  logoDot: {
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 3,
  },
  intro: {
    marginBottom: 22,
  },
  title: {
    fontSize: 23,
    fontWeight: '900',
    color: COLORS.text,
  },
  description: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 7,
    lineHeight: 19,
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 17,
  },
  field: {
    marginBottom: 17,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  input: {
    minHeight: 49,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    fontSize: 12,
    color: COLORS.text,
  },
  textArea: {
    height: 115,
    paddingTop: 13,
  },
  characterCount: {
    textAlign: 'right',
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 5,
    marginBottom: 15,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 19,
  },
  categoryButton: {
    minWidth: '30%',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  categoryButtonSelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.primary,
  },
  categoryIcon: {
    fontSize: 21,
    marginBottom: 5,
  },
  categoryText: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '700',
  },
  categoryTextSelected: {
    color: COLORS.primary,
  },
  profileNotice: {
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    padding: 11,
    marginBottom: 17,
  },
  profileNoticeText: {
    color: COLORS.primary,
    fontSize: 11,
    lineHeight: 16,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    borderRadius: 13,
    padding: 14,
    marginTop: 17,
  },
  noticeIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.text,
    lineHeight: 17,
  },
  publishButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 15,
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  publishButtonDisabled: {
    opacity: 0.6,
  },
  publishButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '900',
  },
  footer: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 22,
  },
});
