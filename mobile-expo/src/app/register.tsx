
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import FormoLogo from '@/components/formo-logo';
import { useAuth } from '@/contexts/auth-context';
import type { AccountType } from '@/lib/auth';
import { Brand, Colors, Radius } from '@/constants/theme';

export default function RegisterScreen() {
  const { register, resendRegistrationConfirmation } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [accountType, setAccountType] =
    useState<AccountType | null>(null);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [resendMessage, setResendMessage] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleRegister() {
    if (loading || resending) return;

    const cleanFirstName = firstName.trim();
    const cleanLastName = lastName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    setError('');
    setResendMessage('');

    if (
      !cleanFirstName ||
      !cleanLastName ||
      !cleanEmail ||
      !cleanPhone
    ) {
      setError('Completá todos los campos para continuar.');
      return;
    }

    if (!accountType) {
      setError('Seleccioná qué querés hacer en FORMO.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Ingresá un correo electrónico válido.');
      return;
    }

    const phoneDigits = cleanPhone.replace(/\D/g, '');

    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      setError('Ingresá un número de teléfono válido.');
      return;
    }

    if (cleanFirstName.length > 60 || cleanLastName.length > 60) {
      setError('El nombre y el apellido no pueden superar los 60 caracteres.');
      return;
    }

    try {
      setLoading(true);

      await register({
        firstName: cleanFirstName,
        lastName: cleanLastName,
        email: cleanEmail,
        phone: cleanPhone,
        accountType,
      });

      setEmail(cleanEmail);
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar el registro.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendConfirmation() {
    if (resending || loading) return;

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError('No encontramos el correo del registro.');
      return;
    }

    setError('');
    setResendMessage('');

    try {
      setResending(true);
      await resendRegistrationConfirmation(cleanEmail);
      setResendMessage(
        'Solicitamos un nuevo correo de confirmación. Revisá tu bandeja de entrada y spam.',
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo reenviar el correo de confirmación.',
      );
    } finally {
      setResending(false);
    }
  }

  function handleBack() {
    if (loading || resending) return;

    router.replace('/(tabs)/profile');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <FormoLogo size={48} />

          {success ? (
            <View style={styles.successContainer}>
              <View style={styles.successIcon}>
                <Ionicons
                  name="mail-open-outline"
                  size={34}
                  color={Brand.primary}
                />
              </View>

              <Text style={styles.title}>¡Ya casi estás!</Text>

              <Text style={styles.description}>
                Enviamos un correo de verificación a:
              </Text>

              <View style={styles.emailCard}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={Brand.primary}
                />

                <Text style={styles.emailText}>
                  {email.trim().toLowerCase()}
                </Text>
              </View>

              <Text style={styles.description}>
                Abrí el mensaje de FORMO y tocá el enlace para
                verificar tu dirección de correo electrónico.
                Después vas a poder crear tu contraseña y
                finalizar tu registro.
              </Text>

              <View style={styles.infoCard}>
                <Ionicons
                  name="information-circle-outline"
                  size={21}
                  color={Brand.primary}
                />

                <Text style={styles.infoText}>
                  Si no aparece, revisá las carpetas de spam o
                  correo no deseado. Abrí el enlace desde este
                  mismo dispositivo para continuar.
                </Text>
              </View>

              {resendMessage ? (
                <Text
                  style={styles.successMessage}
                  accessibilityRole="alert"
                >
                  {resendMessage}
                </Text>
              ) : null}

              {error ? (
                <Text style={styles.error} accessibilityRole="alert">
                  {error}
                </Text>
              ) : null}

              <Pressable
                style={[
                  styles.secondaryButton,
                  (resending || loading) && styles.disabled,
                ]}
                onPress={handleResendConfirmation}
                disabled={resending || loading}
              >
                {resending ? (
                  <ActivityIndicator color={Brand.primary} />
                ) : (
                  <Text style={styles.secondaryButtonText}>
                    Reenviar correo de confirmación
                  </Text>
                )}
              </Pressable>

              <Pressable
                style={styles.primaryButton}
                onPress={() => router.replace('/(tabs)/profile')}
              >
                <Text style={styles.primaryButtonText}>
                  Volver a FORMO
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={styles.title}>Creá tu cuenta</Text>

              <Text style={styles.description}>
                Sumate a la comunidad de servicios de Formosa.
                Completá tus datos para comenzar.
              </Text>

              <Text style={styles.sectionTitle}>
                ¿Qué querés hacer en FORMO?
              </Text>

              <Pressable
                style={[
                  styles.roleCard,
                  accountType === 'customer' &&
                    styles.roleCardSelected,
                ]}
                onPress={() => setAccountType('customer')}
                disabled={loading}
                accessibilityRole="radio"
                accessibilityState={{
                  checked: accountType === 'customer',
                  disabled: loading,
                }}
              >
                <View style={styles.roleIcon}>
                  <Ionicons
                    name="search-outline"
                    size={25}
                    color={Brand.primary}
                  />
                </View>

                <View style={styles.roleContent}>
                  <Text style={styles.roleTitle}>
                    Quiero contratar servicios
                  </Text>

                  <Text style={styles.roleDescription}>
                    Encontrá profesionales, compará opciones y
                    contactá personas que ofrecen servicios.
                  </Text>
                </View>

                <Ionicons
                  name={
                    accountType === 'customer'
                      ? 'radio-button-on'
                      : 'radio-button-off'
                  }
                  size={22}
                  color={
                    accountType === 'customer'
                      ? Brand.primary
                      : Colors.light.textSecondary
                  }
                />
              </Pressable>

              <Pressable
                style={[
                  styles.roleCard,
                  accountType === 'provider' &&
                    styles.roleCardSelected,
                ]}
                onPress={() => setAccountType('provider')}
                disabled={loading}
                accessibilityRole="radio"
                accessibilityState={{
                  checked: accountType === 'provider',
                  disabled: loading,
                }}
              >
                <View style={[styles.roleIcon, styles.providerIcon]}>
                  <Ionicons
                    name="briefcase-outline"
                    size={25}
                    color={Brand.turquoise}
                  />
                </View>

                <View style={styles.roleContent}>
                  <Text style={styles.roleTitle}>
                    Quiero ofrecer mis servicios
                  </Text>

                  <Text style={styles.roleDescription}>
                    Publicá lo que sabés hacer, conseguí clientes
                    y desarrollá tu actividad en Formosa.
                  </Text>
                </View>

                <Ionicons
                  name={
                    accountType === 'provider'
                      ? 'radio-button-on'
                      : 'radio-button-off'
                  }
                  size={22}
                  color={
                    accountType === 'provider'
                      ? Brand.primary
                      : Colors.light.textSecondary
                  }
                />
              </Pressable>

              <View style={styles.form}>
                <Text style={styles.label}>Nombre</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Tu nombre"
                  placeholderTextColor="#94A3B8"
                  value={firstName}
                  onChangeText={setFirstName}
                  autoCapitalize="words"
                  autoComplete="given-name"
                  returnKeyType="next"
                  maxLength={60}
                  editable={!loading}
                  accessibilityLabel="Nombre"
                />

                <Text style={styles.label}>Apellido</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Tu apellido"
                  placeholderTextColor="#94A3B8"
                  value={lastName}
                  onChangeText={setLastName}
                  autoCapitalize="words"
                  autoComplete="family-name"
                  returnKeyType="next"
                  maxLength={60}
                  editable={!loading}
                  accessibilityLabel="Apellido"
                />

                <Text style={styles.label}>
                  Correo electrónico
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="tu@email.com"
                  placeholderTextColor="#94A3B8"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  keyboardAppearance="light"
                  returnKeyType="next"
                  editable={!loading}
                  accessibilityLabel="Correo electrónico"
                />

                <Text style={styles.label}>
                  Número de teléfono
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Ej. 3704 123456"
                  placeholderTextColor="#94A3B8"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  returnKeyType="done"
                  editable={!loading}
                  accessibilityLabel="Número de teléfono"
                />

                <Text style={styles.passwordHint}>
                  Después de verificar tu correo, vas a crear
                  una contraseña para proteger tu cuenta.
                </Text>

                {error ? (
                  <Text
                    style={styles.error}
                    accessibilityRole="alert"
                  >
                    {error}
                  </Text>
                ) : null}

                <Pressable
                  style={[
                    styles.primaryButton,
                    loading && styles.disabled,
                  ]}
                  onPress={handleRegister}
                  disabled={loading}
                  accessibilityRole="button"
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Crear cuenta y verificar correo
                    </Text>
                  )}
                </Pressable>
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  ¿Ya tenés una cuenta?
                </Text>

                <Pressable
                  onPress={() => router.push('/login')}
                  disabled={loading}
                >
                  <Text style={styles.link}>
                    Iniciar sesión
                  </Text>
                </Pressable>
              </View>
            </>
          )}

          <Pressable
            style={styles.backButton}
            onPress={handleBack}
            disabled={loading || resending}
          >
            <Text style={styles.backText}>Volver</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  title: {
    color: Colors.light.text,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 34,
    marginBottom: 10,
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 24,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 12,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.large,
    padding: 14,
    marginBottom: 11,
  },
  roleCardSelected: {
    borderColor: Brand.primary,
    backgroundColor: '#EAF0FF',
  },
  roleIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerIcon: {
    backgroundColor: '#E6F8F5',
  },
  roleContent: {
    flex: 1,
  },
  roleTitle: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 5,
  },
  roleDescription: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 16,
  },
  form: {
    gap: 10,
    marginTop: 17,
  },
  label: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },
  input: {
    height: 52,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    color: Colors.light.text,
    fontSize: 14,
  },
  passwordHint: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  primaryButton: {
    height: 56,
    borderRadius: 16,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 13,
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Brand.primary,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  secondaryButtonText: {
    color: Brand.primary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  error: {
    color: Colors.light.danger,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  successMessage: {
    color: '#16845B',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 25,
  },
  footerText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  link: {
    color: Brand.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  successContainer: {
    marginTop: 34,
  },
  successIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 14,
    padding: 15,
    marginBottom: 20,
  },
  emailText: {
    flex: 1,
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '700',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#EAF0FF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  infoText: {
    flex: 1,
    color: Colors.light.text,
    fontSize: 12,
    lineHeight: 18,
  },
  backButton: {
    alignSelf: 'center',
    padding: 16,
    marginTop: 12,
  },
  backText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
});
