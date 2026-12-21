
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

import FormoLogo from '@/components/formo-logo';
import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import { getMyServices } from '@/data/service-store';
import { useAuth } from '@/contexts/auth-context';
import { supabase } from '@/lib/supabase';

const STORAGE_KEY = '@formo/user_profile';
const COLORS = Colors.light;

type UserProfile = {
  name: string;
  phone: string;
  location: string;
  bio: string;
};

type AccountType = 'customer' | 'provider';

const INITIAL_PROFILE: UserProfile = {
  name: '',
  phone: '',
  location: 'Formosa Capital',
  bio: '',
};

export default function ProfileScreen() {
  const {
    user,
    isAuthenticated,
    loading: authLoading,
    accountType,
    changeAccountType,
    logout,
  } = useAuth();

  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [serviceCount, setServiceCount] = useState(0);
  const [loadingServices, setLoadingServices] = useState(true);
  const [changingAccountType, setChangingAccountType] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const userStorageKey = user?.id
    ? `${STORAGE_KEY}:${user.id}`
    : null;

  const loadProfile = useCallback(async () => {
    if (authLoading) return;

    if (!isAuthenticated || !userStorageKey) {
      setProfile(INITIAL_PROFILE);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const stored = await AsyncStorage.getItem(userStorageKey);

      if (stored) {
        const parsed = JSON.parse(stored) as Partial<UserProfile>;

        setProfile({
          ...INITIAL_PROFILE,
          ...parsed,
        });
      } else {
        setProfile(INITIAL_PROFILE);
      }
    } catch {
      Alert.alert('Error', 'No se pudo cargar tu perfil.');
      setProfile(INITIAL_PROFILE);
    } finally {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, userStorageKey]);

  const loadServiceCount = useCallback(async () => {
    if (authLoading) return;

    if (!isAuthenticated) {
      setServiceCount(0);
      setLoadingServices(false);
      return;
    }

    try {
      const services = await getMyServices();
      setServiceCount(services.length);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar tus publicaciones.');
    } finally {
      setLoadingServices(false);
    }
  }, [authLoading, isAuthenticated]);

  const loadAdminStatus = useCallback(async () => {
    if (authLoading) return;

    if (!isAuthenticated || !user || user.is_anonymous) {
      setIsAdmin(false);
      return;
    }

    try {
      const { data, error } = await supabase.rpc(
        'is_current_user_admin',
      );

      if (error) throw error;

      setIsAdmin(data === true);
    } catch (error) {
      console.error('Error verificando permisos administrativos:', error);
      setIsAdmin(false);
    }
  }, [authLoading, isAuthenticated, user?.id]);
  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useFocusEffect(
    useCallback(() => {
      if (authLoading) return;

      if (!isAuthenticated) {
        setServiceCount(0);
        setLoadingServices(false);
        return;
      }

      setLoadingServices(true);
      void loadServiceCount();
    }, [authLoading, isAuthenticated, loadServiceCount]),
  );

  useFocusEffect(
    useCallback(() => {
      if (!authLoading) void loadAdminStatus();
    }, [authLoading, loadAdminStatus]),
  );


  const updateField = (field: keyof UserProfile, value: string) => {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const requireAccount = (action: string) => {
    if (isAuthenticated) return true;

    Alert.alert(
      'Necesitás una cuenta',
      `Para ${action}, creá una cuenta o iniciá sesión en FORMO.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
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

    return false;
  };

  const handleLogout = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Querés cerrar tu sesión actual?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
              router.replace('/');
            } catch {
              Alert.alert(
                'Error',
                'No se pudo cerrar la sesión.',
              );
            }
          },
        },
      ],
    );
  };

  const handleAccountTypeChange = (nextType: AccountType) => {
    if (!isAuthenticated || !accountType || nextType === accountType) {
      return;
    }

    const isProvider = nextType === 'provider';

    Alert.alert(
      isProvider ? 'Cambiar a proveedor' : 'Cambiar a cliente',
      isProvider
        ? 'Tu cuenta pasará a ser de proveedor. Vas a poder publicar y administrar tus servicios en FORMO.'
        : 'Tu cuenta pasará a ser de cliente. Ya no vas a poder publicar ni administrar servicios mientras mantengas este tipo de cuenta. Tus publicaciones existentes no se eliminarán.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Confirmar cambio',
          onPress: async () => {
            try {
              setChangingAccountType(true);

              await changeAccountType(nextType);

              Alert.alert(
                'Tipo de cuenta actualizado',
                isProvider
                  ? 'Ahora tu cuenta es de proveedor. Ya podés publicar servicios.'
                  : 'Ahora tu cuenta es de cliente. Tus publicaciones anteriores se conservarán.',
              );

              if (!isProvider) {
                router.replace('/profile');
              }
            } catch (error) {
              const message =
                error instanceof Error
                  ? error.message
                  : 'No se pudo actualizar tu tipo de cuenta.';

              Alert.alert('Error', message);
            } finally {
              setChangingAccountType(false);
            }
          },
        },
      ],
    );
  };

  const saveProfile = async () => {
    if (!isAuthenticated || !userStorageKey) {
      Alert.alert(
        'Necesitás una cuenta',
        'Iniciá sesión para guardar tu información personal.',
      );
      return;
    }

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
        userStorageKey,
        JSON.stringify(updatedProfile),
      );

      setProfile(updatedProfile);

      Alert.alert(
        'Perfil actualizado',
        'Tus datos fueron guardados.',
      );
    } catch {
      Alert.alert(
        'Error',
        'No se pudieron guardar los cambios.',
      );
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

  if (loading || authLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />
          <Text style={styles.loadingText}>
            Cargando perfil...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top']}
    >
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
            <FormoLogo size={37} />

            <View style={styles.headerIcon}>
              <Ionicons
                name="settings-outline"
                size={20}
                color={COLORS.primary}
              />
            </View>
          </View>

          <View style={styles.intro}>
            <Text style={styles.eyebrow}>
              TU ESPACIO PERSONAL
            </Text>

            <Text style={styles.title}>
              Mi perfil
            </Text>

            <Text style={styles.subtitle}>
              {isAuthenticated
                ? 'Administrá tu información y tu actividad en FORMO.'
                : 'Accedé a tu cuenta para administrar tu actividad en FORMO.'}
            </Text>
          </View>

          {!isAuthenticated ? (
            <>
              <View style={styles.visitorCard}>
                <View style={styles.visitorIcon}>
                  <Ionicons
                    name="person-outline"
                    size={35}
                    color={COLORS.primary}
                  />
                </View>

                <Text style={styles.visitorTitle}>
                  Estás navegando como visitante
                </Text>

                <Text style={styles.visitorDescription}>
                  Todavía no tenés una sesión iniciada. Podés explorar
                  los servicios, comercios y eventos de Formosa sin
                  registrarte.
                </Text>

                <View style={styles.visitorDivider} />

                <View style={styles.visitorFeature}>
                  <Ionicons
                    name="search-outline"
                    size={19}
                    color={Brand.turquoise}
                  />
                  <Text style={styles.visitorFeatureText}>
                    Descubrí profesionales y servicios locales.
                  </Text>
                </View>

                <View style={styles.visitorFeature}>
                  <Ionicons
                    name="storefront-outline"
                    size={19}
                    color={Brand.turquoise}
                  />
                  <Text style={styles.visitorFeatureText}>
                    Conocé comercios, productos y promociones.
                  </Text>
                </View>

                <View style={styles.visitorFeature}>
                  <Ionicons
                    name="calendar-outline"
                    size={19}
                    color={Brand.turquoise}
                  />
                  <Text style={styles.visitorFeatureText}>
                    Explorá eventos y actividades de la ciudad.
                  </Text>
                </View>

                <Pressable
                  style={styles.accountPrimaryButton}
                  onPress={() => router.push('/register')}
                >
                  <Ionicons
                    name="person-add-outline"
                    size={18}
                    color={Brand.white}
                  />

                  <Text style={styles.accountPrimaryText}>
                    Crear cuenta
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.accountSecondaryButton}
                  onPress={() => router.push('/login')}
                >
                  <Text style={styles.accountSecondaryText}>
                    Ya tengo una cuenta · Iniciar sesión
                  </Text>
                </Pressable>
              </View>

              <Pressable
                style={styles.exploreButton}
                onPress={() => router.push('/explore')}
              >
                <Ionicons
                  name="compass-outline"
                  size={20}
                  color={COLORS.primary}
                />

                <Text style={styles.exploreButtonText}>
                  Seguir explorando FORMO
                </Text>

                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </>
          ) : (
            <>
              {/* PERFIL PERSONAL */}

              <View style={styles.profileCard}>
                <View style={styles.profileCardTop}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {initials}
                    </Text>

                    <View style={styles.avatarStatus} />
                  </View>

                  <View style={styles.memberBadge}>
                    <Ionicons
                      name="checkmark-circle"
                      size={13}
                      color={Brand.turquoise}
                    />

                    <Text style={styles.memberBadgeText}>
                      CIUDADANO REGISTRADO
                    </Text>
                  </View>
                </View>

                <Text style={styles.profileName}>
                  {profile.name.trim() ||
                    user?.user_metadata?.full_name ||
                    'Tu nombre'}
                </Text>

                <View style={styles.locationRow}>
                  <Ionicons
                    name="location-outline"
                    size={15}
                    color={COLORS.textSecondary}
                  />

                  <Text style={styles.profileLocation}>
                    {profile.location || 'Agregá tu ubicación'}
                  </Text>
                </View>

                {profile.bio.trim().length > 0 && (
                  <Text
                    style={styles.profileBio}
                    numberOfLines={3}
                  >
                    {profile.bio}
                  </Text>
                )}

                <View style={styles.statsContainer}>
                  <View style={styles.statItem}>
                    <Text style={styles.statNumber}>
                      {loadingServices ? '...' : serviceCount}
                    </Text>

                    <Text style={styles.statLabel}>
                      Servicios publicados
                    </Text>
                  </View>

                  <View style={styles.statDivider} />

                  <View style={styles.statItem}>
                    <Ionicons
                      name="people-outline"
                      size={20}
                      color={Brand.turquoise}
                    />

                    <Text style={styles.statLabel}>
                      Talento local
                    </Text>
                  </View>
                </View>
              </View>

              {/* ESTADO DE LA CUENTA */}

              <View style={styles.accountCard}>
                <View style={styles.accountHeader}>
                  <View style={styles.accountIcon}>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={23}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.accountHeaderInfo}>
                    <Text style={styles.accountTitle}>
                      Tu cuenta FORMO
                    </Text>

                    <Text style={styles.accountDescription}>
                      {user?.email || 'Cuenta registrada'}
                    </Text>
                  </View>
                </View>

                <Pressable
                  style={styles.logoutButton}
                  onPress={handleLogout}
                >
                  <Ionicons
                    name="log-out-outline"
                    size={18}
                    color={COLORS.danger}
                  />

                  <Text style={styles.logoutButtonText}>
                    Cerrar sesión
                  </Text>
                </Pressable>
              </View>

              {isAdmin && (
                <Pressable
                  style={styles.adminCard}
                  onPress={() => router.push('/admin' as never)}
                >
                  <View style={styles.adminIcon}>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={23}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.adminInfo}>
                    <Text style={styles.adminTitle}>
                      Panel de administración
                    </Text>
                    <Text style={styles.adminDescription}>
                      Herramientas internas de FORMO.
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={COLORS.textSecondary}
                  />
                </Pressable>
              )}
              {isAdmin && (
                <Pressable
                  style={styles.adminCard}
                  onPress={() => router.push('/admin' as never)}
                >
                  <View style={styles.adminIcon}>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={23}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.adminInfo}>
                    <Text style={styles.adminTitle}>
                      Panel de administración
                    </Text>
                    <Text style={styles.adminDescription}>
                      Herramientas internas de FORMO.
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={COLORS.textSecondary}
                  />
                </Pressable>
              )}
              {/* TIPO DE CUENTA */}

              <View style={styles.accountTypeCard}>
                <View style={styles.accountTypeHeader}>
                  <View style={styles.accountTypeIcon}>
                    <Ionicons
                      name="swap-horizontal-outline"
                      size={22}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.accountTypeHeaderInfo}>
                    <Text style={styles.sectionTitle}>
                      Tipo de cuenta
                    </Text>

                    <Text style={styles.sectionSubtitle}>
                      Elegí cómo querés participar en FORMO.
                    </Text>
                  </View>
                </View>

                {accountType === null ? (
                  <View style={styles.accountTypeLoading}>
                    <ActivityIndicator
                      size="small"
                      color={COLORS.primary}
                    />
                    <Text style={styles.accountTypeLoadingText}>
                      Cargando tipo de cuenta...
                    </Text>
                  </View>
                ) : (
                  <>
                    <Pressable
                      style={[
                        styles.accountTypeOption,
                        accountType === 'customer' &&
                          styles.accountTypeOptionSelected,
                      ]}
                      onPress={() =>
                        handleAccountTypeChange('customer')
                      }
                      disabled={changingAccountType}
                    >
                      <View
                        style={[
                          styles.accountTypeOptionIcon,
                          accountType === 'customer' &&
                            styles.accountTypeOptionIconSelected,
                        ]}
                      >
                        <Ionicons
                          name="search-outline"
                          size={21}
                          color={
                            accountType === 'customer'
                              ? Brand.white
                              : COLORS.primary
                          }
                        />
                      </View>

                      <View style={styles.accountTypeOptionInfo}>
                        <Text style={styles.accountTypeOptionTitle}>
                          Cliente
                        </Text>

                        <Text style={styles.accountTypeOptionDescription}>
                          Buscá profesionales y contratá servicios.
                        </Text>
                      </View>

                      {accountType === 'customer' ? (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color={Brand.turquoise}
                        />
                      ) : (
                        <Ionicons
                          name="radio-button-off"
                          size={22}
                          color={COLORS.textSecondary}
                        />
                      )}
                    </Pressable>

                    <Pressable
                      style={[
                        styles.accountTypeOption,
                        accountType === 'provider' &&
                          styles.accountTypeOptionSelected,
                      ]}
                      onPress={() =>
                        handleAccountTypeChange('provider')
                      }
                      disabled={changingAccountType}
                    >
                      <View
                        style={[
                          styles.accountTypeOptionIcon,
                          accountType === 'provider' &&
                            styles.accountTypeOptionIconSelected,
                        ]}
                      >
                        <Ionicons
                          name="briefcase-outline"
                          size={21}
                          color={
                            accountType === 'provider'
                              ? Brand.white
                              : COLORS.primary
                          }
                        />
                      </View>

                      <View style={styles.accountTypeOptionInfo}>
                        <Text style={styles.accountTypeOptionTitle}>
                          Proveedor
                        </Text>

                        <Text style={styles.accountTypeOptionDescription}>
                          Ofrecé tus servicios y conectá con clientes.
                        </Text>
                      </View>

                      {accountType === 'provider' ? (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color={Brand.turquoise}
                        />
                      ) : (
                        <Ionicons
                          name="radio-button-off"
                          size={22}
                          color={COLORS.textSecondary}
                        />
                      )}
                    </Pressable>

                    {changingAccountType && (
                      <View style={styles.changingAccountType}>
                        <ActivityIndicator
                          size="small"
                          color={COLORS.primary}
                        />
                        <Text style={styles.accountTypeLoadingText}>
                          Actualizando tipo de cuenta...
                        </Text>
                      </View>
                    )}

                    <Text style={styles.accountTypeNote}>
                      Podés cambiar esta configuración cuando quieras.
                      Tus publicaciones existentes no se eliminan al
                      cambiar a cliente.
                    </Text>
                  </>
                )}
              </View>

              {/* ACTIVIDAD */}

              <View style={styles.quickSection}>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={styles.sectionTitle}>
                      Mi actividad
                    </Text>

                    <Text style={styles.sectionSubtitle}>
                      Tus herramientas y publicaciones.
                    </Text>
                  </View>

                  <Ionicons
                    name="grid-outline"
                    size={21}
                    color={COLORS.primary}
                  />
                </View>

                <Pressable
                  style={styles.myServicesCard}
                  onPress={() => {
                    if (requireAccount('administrar tus servicios')) {
                      router.push('/my-services' as never);
                    }
                  }}
                >
                  <View style={styles.quickIcon}>
                    <Ionicons
                      name="briefcase-outline"
                      size={23}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.quickInfo}>
                    <Text style={styles.quickTitle}>
                      Mis servicios
                    </Text>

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
                    color={COLORS.textSecondary}
                  />
                </Pressable>

                <View style={styles.shortcuts}>
                  <Shortcut
                    icon="search-outline"
                    label="Explorar"
                    onPress={() => router.push('/explore')}
                  />

                  <Shortcut
                    icon="add-circle-outline"
                    label="Publicar"
                    onPress={() => {
                      if (requireAccount('publicar servicios')) {
                        router.push('/publish');
                      }
                    }}
                  />

                  <Shortcut
                    icon="chatbubble-outline"
                    label="Mensajes"
                    onPress={() => {
                      if (requireAccount('enviar mensajes')) {
                        router.push('/messages');
                      }
                    }}
                  />
                </View>
              </View>

              {/* INFORMACIÓN PERSONAL */}

              <View style={styles.formCard}>
                <View style={styles.formHeader}>
                  <View style={styles.formHeaderIcon}>
                    <Ionicons
                      name="person-outline"
                      size={20}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={styles.formHeaderText}>
                    <Text style={styles.sectionTitle}>
                      Información personal
                    </Text>

                    <Text style={styles.sectionSubtitle}>
                      Mantené tus datos actualizados.
                    </Text>
                  </View>
                </View>

                <FormField
                  label="Nombre y apellido"
                  placeholder="Ej. Juan Pérez"
                  value={profile.name}
                  onChangeText={(value) => updateField('name', value)}
                  icon="person-outline"
                  maxLength={60}
                />

                <FormField
                  label="Teléfono de contacto"
                  placeholder="Ej. 3704 123456"
                  value={profile.phone}
                  onChangeText={(value) => updateField('phone', value)}
                  icon="call-outline"
                  keyboardType="phone-pad"
                  maxLength={25}
                />

                <FormField
                  label="Ubicación"
                  placeholder="Ej. Formosa Capital"
                  value={profile.location}
                  onChangeText={(value) => updateField('location', value)}
                  icon="location-outline"
                  maxLength={80}
                />

                <Text style={styles.label}>
                  Sobre mí
                </Text>

                <TextInput
                  style={[styles.input, styles.bioInput]}
                  placeholder="Contanos un poco sobre vos, tu experiencia y tus intereses..."
                  placeholderTextColor={COLORS.textSecondary}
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
                    <ActivityIndicator color={Brand.white} />
                  ) : (
                    <>
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={19}
                        color={Brand.white}
                      />

                      <Text style={styles.saveButtonText}>
                        Guardar cambios
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </>
          )}

          {/* PIE */}

          <View style={styles.footerCard}>
            <FormoLogo size={27} />

            <Text style={styles.footer}>
              Conectando personas y servicios de nuestra ciudad.
            </Text>

            <Text style={styles.version}>
              Red local de servicios · Formosa
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Shortcut({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={styles.shortcutCard}
      onPress={onPress}
    >
      <Ionicons
        name={icon}
        size={23}
        color={COLORS.primary}
      />

      <Text style={styles.shortcutText}>
        {label}
      </Text>
    </Pressable>
  );
}

function FormField({
  label,
  placeholder,
  value,
  onChangeText,
  icon,
  maxLength,
  keyboardType,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  maxLength: number;
  keyboardType?: 'default' | 'phone-pad';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
      </Text>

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
          keyboardType={keyboardType ?? 'default'}
          maxLength={maxLength}
        />
      </View>
    </View>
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
    padding: Spacing.three,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 29,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.medium,
    backgroundColor: COLORS.backgroundSelected,
    justifyContent: 'center',
    alignItems: 'center',
  },
  intro: {
    marginBottom: 21,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '900',
    color: Brand.turquoise,
    letterSpacing: 1.4,
    marginBottom: 7,
  },
  title: {
    fontSize: 29,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 7,
    lineHeight: 19,
  },
  visitorCard: {
    backgroundColor: Brand.white,
    borderRadius: Radius.extraLarge,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  visitorIcon: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: COLORS.backgroundSelected,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 19,
  },
  visitorTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },
  visitorDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 10,
  },
  visitorDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    alignSelf: 'stretch',
    marginVertical: 20,
  },
  visitorFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 11,
    marginBottom: 15,
  },
  visitorFeatureText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.text,
  },
  accountPrimaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: Radius.medium,
    minHeight: 51,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    marginTop: 12,
  },
  accountPrimaryText: {
    color: Brand.white,
    fontWeight: '800',
    fontSize: 14,
  },
  accountSecondaryButton: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: Radius.medium,
    minHeight: 48,
    padding: 13,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    marginTop: 10,
  },
  accountSecondaryText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 13,
    textAlign: 'center',
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: Brand.white,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginTop: 16,
  },
  exploreButtonText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  profileCard: {
    backgroundColor: Brand.white,
    borderRadius: Radius.extraLarge,
    padding: 21,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarText: {
    fontSize: 27,
    fontWeight: '900',
    color: COLORS.primary,
  },
  avatarStatus: {
    position: 'absolute',
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: Brand.turquoise,
    borderWidth: 3,
    borderColor: Brand.white,
    right: -2,
    bottom: 1,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E9F8F5',
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  memberBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 0.4,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 7,
  },
  profileLocation: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  profileBio: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
  },
  statsContainer: {
    flexDirection: 'row',
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 20,
    paddingTop: 17,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: COLORS.border,
  },
  statNumber: {
    fontSize: 23,
    fontWeight: '900',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  accountCard: {
    backgroundColor: Brand.white,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginTop: 18,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  accountIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountHeaderInfo: {
    flex: 1,
  },
  accountTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },
  accountDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: '#F2DADA',
    borderRadius: Radius.medium,
    minHeight: 48,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  logoutButtonText: {
    color: COLORS.danger,
    fontWeight: '800',
    fontSize: 13,
  },
  adminCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: '#C9D8F8',
    borderRadius: Radius.large,
    padding: 15,
    marginTop: 14,
  },
  adminIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminInfo: {
    flex: 1,
  },
  adminTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },
  adminDescription: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },  accountTypeCard: {
    backgroundColor: Brand.white,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginTop: 18,
  },
  accountTypeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 15,
  },
  accountTypeIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountTypeHeaderInfo: {
    flex: 1,
  },
  accountTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: Radius.medium,
    marginTop: 9,
  },
  accountTypeOptionSelected: {
    borderColor: Brand.turquoise,
    backgroundColor: '#F0FAF9',
  },
  accountTypeOptionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountTypeOptionIconSelected: {
    backgroundColor: COLORS.primary,
  },
  accountTypeOptionInfo: {
    flex: 1,
  },
  accountTypeOptionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },
  accountTypeOptionDescription: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  accountTypeLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingVertical: 18,
  },
  accountTypeLoadingText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  changingAccountType: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingTop: 15,
  },
  accountTypeNote: {
    fontSize: 10,
    lineHeight: 16,
    color: COLORS.textSecondary,
    marginTop: 14,
  },
  quickSection: {
    marginTop: 27,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  myServicesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: Radius.large,
    padding: 14,
  },
  quickIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.backgroundSelected,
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
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  countBadge: {
    minWidth: 29,
    height: 29,
    borderRadius: 10,
    backgroundColor: COLORS.backgroundSelected,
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
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: Radius.medium,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 8,
  },
  shortcutText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.text,
  },
  formCard: {
    backgroundColor: Brand.white,
    borderRadius: Radius.extraLarge,
    padding: 19,
    marginTop: 25,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  formHeaderIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formHeaderText: {
    flex: 1,
  },
  field: {
    marginTop: 15,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  inputContainer: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: Radius.medium,
    paddingHorizontal: 13,
  },
  inputInline: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    paddingVertical: 12,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: Radius.medium,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 13,
    color: COLORS.text,
  },
  bioInput: {
    minHeight: 105,
    paddingTop: 13,
  },
  characterCount: {
    textAlign: 'right',
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 7,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    borderRadius: Radius.medium,
    minHeight: 53,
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
    color: Brand.white,
    fontSize: 14,
    fontWeight: '900',
  },
  footerCard: {
    alignItems: 'center',
    marginTop: 27,
    paddingVertical: 15,
  },
  footer: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 11,
  },
  version: {
    textAlign: 'center',
    color: COLORS.textSecondary,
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
    color: COLORS.textSecondary,
    fontSize: 13,
  },
});
