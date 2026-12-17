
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

import FormoLogo from '@/components/formo-logo';
import { useAuth } from '@/contexts/auth-context';
import { Colors } from '@/constants/theme';

export default function CompleteRegistrationScreen() {
  const { completeGuestRegistration } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleComplete() {
    if (!password || !confirmPassword) {
      setError('Completá ambos campos.');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      await completeGuestRegistration(password);

      router.replace('/(tabs)/profile');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el registro.',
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
      >
        <View style={styles.content}>
          <FormoLogo size={52} />

          <Text style={styles.title}>
            Creá tu contraseña
          </Text>

          <Text style={styles.description}>
            Tu correo ya fue verificado. Elegí una contraseña para
            completar tu cuenta de FORMO.
          </Text>

          <View style={styles.form}>
            <Text style={styles.label}>
              Contraseña
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor="#94A3B8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
            />

            <Text style={styles.label}>
              Repetir contraseña
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Volvé a ingresar tu contraseña"
              placeholderTextColor="#94A3B8"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
            />

            {error ? (
              <Text style={styles.error}>
                {error}
              </Text>
            ) : null}

            <Pressable
              style={[
                styles.primaryButton,
                loading && styles.disabled,
              ]}
              onPress={handleComplete}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  Completar registro
                </Text>
              )}
            </Pressable>
          </View>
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
    marginBottom: 10,
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 26,
  },
  form: {
    gap: 10,
  },
  label: {
    color: Colors.light.text,
    fontSize: 14,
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
    fontSize: 15,
  },
  primaryButton: {
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  disabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  error: {
    color: Colors.light.danger,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
});
