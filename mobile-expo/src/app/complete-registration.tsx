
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

export default function CompleteRegistrationScreen() {
  const { completeRegistration } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleCompleteRegistration() {
    if (loading) return;

    setError('');

    if (!password || !confirmPassword) {
      setError('Completá ambos campos de contraseña.');
      return;
    }

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError(
        'La contraseña debe incluir al menos una mayúscula y un número.',
      );
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    try {
      setLoading(true);

      await completeRegistration(password);

      router.replace('/(tabs)/profile');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el registro. Intentá nuevamente.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboardContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <FormoLogo size={58} />

          <View style={styles.content}>
            <View style={styles.successIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={34}
                color={Brand.primary}
              />
            </View>

            <Text style={styles.title}>Correo verificado</Text>

            <Text style={styles.description}>
              Tu correo electrónico ya está confirmado. Ahora creá
              una contraseña para proteger tu cuenta y finalizar tu
              registro en FORMO.
            </Text>

            <Text style={styles.label}>Crear contraseña</Text>

            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Mínimo 8 caracteres"
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  setError('');
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                maxLength={128}
                editable={!loading}
                returnKeyType="next"
                accessibilityLabel="Crear contraseña"
              />

              <Pressable
                onPress={() => setShowPassword((value) => !value)}
                hitSlop={10}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={21}
                  color={Colors.light.textSecondary}
                />
              </Pressable>
            </View>

            <Text style={styles.label}>Confirmar contraseña</Text>

            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Repetí tu contraseña"
                placeholderTextColor="#94A3B8"
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  setError('');
                }}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                maxLength={128}
                editable={!loading}
                returnKeyType="done"
                onSubmitEditing={handleCompleteRegistration}
                accessibilityLabel="Confirmar contraseña"
              />

              <Pressable
                onPress={() =>
                  setShowConfirmPassword((value) => !value)
                }
                hitSlop={10}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel={
                  showConfirmPassword
                    ? 'Ocultar confirmación de contraseña'
                    : 'Mostrar confirmación de contraseña'
                }
              >
                <Ionicons
                  name={
                    showConfirmPassword
                      ? 'eye-off-outline'
                      : 'eye-outline'
                  }
                  size={21}
                  color={Colors.light.textSecondary}
                />
              </Pressable>
            </View>

            <Text style={styles.hint}>
              Usá al menos 8 caracteres, una mayúscula y un número.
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
                styles.button,
                loading && styles.disabled,
              ]}
              onPress={handleCompleteRegistration}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Finalizar registro"
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>
                  Finalizar registro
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
  keyboardContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    paddingVertical: 36,
  },
  content: {
    width: '100%',
    maxWidth: 440,
  },
  successIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 38,
    marginBottom: 10,
  },
  title: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 18,
    marginBottom: 10,
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 22,
  },
  label: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 8,
  },
  passwordContainer: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 14,
    paddingHorizontal: 16,
  },
  passwordInput: {
    flex: 1,
    height: 50,
    color: Colors.light.text,
    fontSize: 14,
  },
  hint: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 9,
  },
  error: {
    color: Colors.light.danger,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  button: {
    height: 56,
    borderRadius: 16,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  disabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
