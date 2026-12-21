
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
import { Brand, Colors } from '@/constants/theme';

export default function ForgotPasswordScreen() {
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit() {
    if (loading) return;

    const normalizedEmail = email.trim().toLowerCase();

    setError('');

    if (!normalizedEmail) {
      setError('Ingresá tu correo electrónico.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Ingresá un correo electrónico válido.');
      return;
    }

    try {
      setLoading(true);
      await requestPasswordReset(normalizedEmail);
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar el correo de recuperación.',
      );
    } finally {
      setLoading(false);
    }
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
            <>
              <View style={styles.successIcon}>
                <Ionicons
                  name="mail-open-outline"
                  size={34}
                  color={Brand.primary}
                />
              </View>

              <Text style={styles.title}>
                Revisá tu correo
              </Text>

              <Text style={styles.description}>
                Si existe una cuenta asociada a esta dirección,
                recibirás un correo con instrucciones para
                restablecer tu contraseña.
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

              <View style={styles.infoCard}>
                <Ionicons
                  name="information-circle-outline"
                  size={21}
                  color={Brand.primary}
                />
                <Text style={styles.infoText}>
                  Revisá también las carpetas de spam o correo
                  no deseado. El enlace tiene un tiempo de
                  validez limitado.
                </Text>
              </View>

              <Pressable
                style={styles.primaryButton}
                onPress={() => router.replace('/login')}
              >
                <Text style={styles.primaryButtonText}>
                  Volver al inicio de sesión
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.title}>
                Recuperar contraseña
              </Text>

              <Text style={styles.description}>
                Ingresá el correo electrónico asociado a tu
                cuenta de FORMO. Te enviaremos un enlace para
                crear una contraseña nueva.
              </Text>

              <View style={styles.form}>
                <Text style={styles.label}>
                  Correo electrónico
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="tu@email.com"
                  placeholderTextColor="#94A3B8"
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    setError('');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  editable={!loading}
                  maxLength={254}
                  returnKeyType="send"
                  onSubmitEditing={handleSubmit}
                  accessibilityLabel="Correo electrónico"
                />

                {error ? (
                  <Text style={styles.error} accessibilityRole="alert">
                    {error}
                  </Text>
                ) : null}

                <Pressable
                  style={[
                    styles.primaryButton,
                    loading && styles.disabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={loading}
                  accessibilityRole="button"
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Enviar enlace de recuperación
                    </Text>
                  )}
                </Pressable>
              </View>

              <Pressable
                style={styles.backButton}
                onPress={() => router.replace('/login')}
                disabled={loading}
              >
                <Text style={styles.backText}>
                  Volver al inicio de sesión
                </Text>
              </Pressable>
            </>
          )}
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
    padding: 28,
    paddingVertical: 36,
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
    marginTop: 38,
    marginBottom: 12,
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 28,
  },
  form: {
    gap: 12,
  },
  label: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
  },
  input: {
    height: 54,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    color: Colors.light.text,
    fontSize: 15,
  },
  primaryButton: {
    height: 56,
    borderRadius: 16,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  disabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  error: {
    color: Colors.light.danger,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  backButton: {
    alignSelf: 'center',
    padding: 16,
    marginTop: 20,
  },
  backText: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  successIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 36,
    marginBottom: 8,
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
    marginBottom: 18,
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
});
