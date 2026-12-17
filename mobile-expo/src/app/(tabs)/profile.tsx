
import { useCallback, useEffect, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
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

import { getMyServices } from '@/data/service-store';

const STORAGE_KEY = '@formo/user_profile';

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

type UserProfile = {
  name: string;
  phone: string;
  location: string;
  bio: string;
};

const INITIAL_PROFILE: UserProfile = {
  name: '',
  phone: '',
  location: 'Formosa Capital',
  bio: '',
};

export default function ProfileScreen() {
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [serviceCount, setServiceCount] = useState(0);
  const [loadingServices, setLoadingServices] = useState(true);

  const loadProfile = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);

      if (stored) {
        const parsed = JSON.parse(stored) as Partial<UserProfile>;

        setProfile({
          ...INITIAL_PROFILE,
          ...parsed,
        });
      }
    } catch {
      Alert.alert('Error', 'No se pudo cargar tu perfil.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadServiceCount = useCallback(async () => {
    try {
      const services = await getMyServices();
      setServiceCount(services.length);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar tus publicaciones.');
    } finally {
      setLoadingServices(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useFocusEffect(
    useCallback(() => {
      loadServiceCount();
    }, [loadServiceCount]),
  );

  const updateField = (field: keyof UserProfile, value: string) => {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const saveProfile = async () => {
    if (!profile.name.trim()) {
      Alert.alert(
        'Nombre requerido',
        'Ingresá tu nombre para guardar el perfil.',
      );
      return;
    }

    try {
      setSaving(true);

      const updatedProfile = {
        ...profile,
        name: profile.name.trim(),
        phone: profile.phone.trim(),
        location: profile.location.trim(),
        bio: profile.bio.trim(),
      };

      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedProfile),
      );

      setProfile(updatedProfile);

      Alert.alert('Perfil actualizado', 'Tus datos fueron guardados.');
    } catch {
      Alert.alert('Error', 'No se pudieron guardar los cambios.');
    } finally {
      setSaving(false);
    }
  };

  const initials = profile.name.trim()
    ? profile.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
    : 'F';

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando perfil...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Mi perfil</Text>
            <Text style={styles.subtitle}>
              Administrá tu información en FORMO.
            </Text>
          </View>

          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>

            <Text style={styles.profileName}>
              {profile.name.trim() || 'Tu nombre'}
            </Text>

            <View style={styles.locationRow}>
              <Ionicons
                name="location-outline"
                size={15}
                color={COLORS.muted}
              />
              <Text style={styles.profileLocation}>
                {profile.location || 'Agregá tu ubicación'}
              </Text>
            </View>

            <View style={styles.memberBadge}>
              <Text style={styles.memberBadgeText}>
                COMUNIDAD FORMO
              </Text>
            </View>

            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>
                  {loadingServices ? '...' : serviceCount}
                </Text>
                <Text style={styles.statLabel}>Servicios publicados</Text>
              </View>
            </View>
          </View>

          <View style={styles.quickSection}>
            <Text style={styles.sectionTitle}>Mi actividad</Text>

            <Pressable
              style={styles.myServicesCard}
              onPress={() => router.push('/my-services' as never)}
            >
              <View style={styles.quickIcon}>
                <Ionicons
                  name="briefcase-outline"
                  size={23}
                  color={COLORS.primary}
                />
              </View>

              <View style={styles.quickInfo}>
                <Text style={styles.quickTitle}>Mis servicios</Text>
                <Text style={styles.quickDescription}>
                  Administrá tus publicaciones.
                </Text>
              </View>

              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {loadingServices ? '...' : serviceCount}
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={19}
                color={COLORS.muted}
              />
            </Pressable>

            <View style={styles.shortcuts}>
              <Pressable
                style={styles.shortcutCard}
                onPress={() => router.push('/explore')}
              >
                <Ionicons
                  name="search-outline"
                  size={23}
                  color={COLORS.primary}
                />
                <Text style={styles.shortcutText}>Explorar</Text>
              </Pressable>

              <Pressable
                style={styles.shortcutCard}
                onPress={() => router.push('/publish')}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={23}
                  color={COLORS.primary}
                />
                <Text style={styles.shortcutText}>Publicar</Text>
              </Pressable>

              <Pressable
                style={styles.shortcutCard}
                onPress={() => router.push('/messages')}
              >
                <Ionicons
                  name="chatbubble-outline"
                  size={23}
                  color={COLORS.primary}
                />
                <Text style={styles.shortcutText}>Mensajes</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.formCard}>
            <View style={styles.formHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  Información personal
                </Text>
                <Text style={styles.formSubtitle}>
                  Estos datos forman parte de tu perfil.
                </Text>
              </View>

              <Ionicons
                name="person-circle-outline"
                size={27}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.label}>Nombre y apellido *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Juan Pérez"
              placeholderTextColor={COLORS.muted}
              value={profile.name}
              onChangeText={(value) => updateField('name', value)}
              maxLength={60}
            />

            <Text style={styles.label}>Teléfono de contacto</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: 3704 123456"
              placeholderTextColor={COLORS.muted}
              value={profile.phone}
              onChangeText={(value) => updateField('phone', value)}
              keyboardType="phone-pad"
              maxLength={25}
            />

            <Text style={styles.label}>Ubicación</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Formosa Capital"
              placeholderTextColor={COLORS.muted}
              value={profile.location}
              onChangeText={(value) => updateField('location', value)}
              maxLength={80}
            />

            <Text style={styles.label}>Sobre mí</Text>
            <TextInput
              style={[styles.input, styles.bioInput]}
              placeholder="Contanos un poco sobre vos..."
              placeholderTextColor={COLORS.muted}
              value={profile.bio}
              onChangeText={(value) => updateField('bio', value)}
              multiline
              textAlignVertical="top"
              maxLength={300}
            />

            <Text style={styles.characterCount}>
              {profile.bio.length}/300 caracteres
            </Text>

            <Pressable
              style={[
                styles.saveButton,
                saving && styles.disabledButton,
              ]}
              onPress={saveProfile}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={19}
                    color={COLORS.white}
                  />
                  <Text style={styles.saveButtonText}>
                    Guardar cambios
                  </Text>
                </>
              )}
            </Pressable>
          </View>

          <View style={styles.footerCard}>
            <Text style={styles.footerTitle}>FORMO</Text>
            <Text style={styles.footer}>
              Conectando personas y servicios de nuestra ciudad.
            </Text>
            <Text style={styles.version}>Red local de servicios · Formosa</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboard: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 27,
    fontWeight: '900',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 6,
  },
  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 29,
    fontWeight: '900',
    color: COLORS.primary,
  },
  profileName: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 14,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  profileLocation: {
    fontSize: 12,
    color: COLORS.muted,
  },
  memberBadge: {
    backgroundColor: COLORS.accent,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: 14,
  },
  memberBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  statsContainer: {
    flexDirection: 'row',
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 22,
    paddingTop: 17,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 23,
    fontWeight: '900',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
  quickSection: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
  },
  myServicesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 15,
    marginTop: 13,
  },
  quickIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickInfo: {
    flex: 1,
    marginLeft: 12,
  },
  quickTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },
  quickDescription: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
  countBadge: {
    minWidth: 29,
    height: 29,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
    paddingHorizontal: 6,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
  },
  shortcuts: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 11,
  },
  shortcutCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 17,
    alignItems: 'center',
    gap: 8,
  },
  shortcutText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.text,
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 19,
    marginTop: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  formSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 13,
    color: COLORS.text,
  },
  bioInput: {
    minHeight: 105,
  },
  characterCount: {
    textAlign: 'right',
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 7,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 23,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '900',
  },
  footerCard: {
    alignItems: 'center',
    marginTop: 25,
    paddingVertical: 15,
  },
  footerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 2,
  },
  footer: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 7,
  },
  version: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 5,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
  },
});
