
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

export default function ResetPasswordScreen() {
  const { updateAccountPassword } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit() {
    if (loading) return;

    setError('');

    if (!password || !confirmPassword) {
      setError('Completá los dos campos de contraseña.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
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

    try {
      setLoading(true);
      await updateAccountPassword(password);
      setSuccess(true);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar la contraseña.',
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
                  name="checkmark-circle-outline"
                  size={36}
                  color={Brand.primary}
                />
              </View>

              <Text style={styles.title}>
                Contraseña actualizada
              </Text>

              <Text style={styles.description}>
                Tu contraseña fue cambiada correctamente.
                Ya podés ingresar a FORMO con tus nuevos datos.
              </Text>

              <Pressable
                style={styles.primaryButton}
                onPress={() => router.replace('/login')}
              >
                <Text style={styles.primaryButtonText}>
                  Ir a iniciar sesión
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.title}>
                Crear nueva contraseña
              </Text>

              <Text style={styles.description}>
                Elegí una contraseña segura para proteger tu
                cuenta de FORMO.
              </Text>

              <View style={styles.form}>
                <Text style={styles.label}>
                  Nueva contraseña
                </Text>

                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Ingresá una contraseña"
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
                    editable={!loading}
                    returnKeyType="next"
                    accessibilityLabel="Nueva contraseña"
                  />

                  <Pressable
                    onPress={() =>
                      setShowPassword((value) => !value)
                    }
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
                      name={
                        showPassword
                          ? 'eye-off-outline'
                          : 'eye-outline'
                      }
                      size={21}
                      color={Colors.light.textSecondary}
                    />
                  </Pressable>
                </View>

                <Text style={styles.hint}>
                  Mínimo 8 caracteres, una mayúscula y un número.
                </Text>

                <Text style={styles.label}>
                  Confirmar contraseña
                </Text>

                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Repetí la contraseña"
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
                    editable={!loading}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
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
                        ? 'Ocultar confirmación'
                        : 'Mostrar confirmación'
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
                      Guardar nueva contraseña
                    </Text>
                  )}
                </Pressable>
              </View>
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
  passwordContainer: {
    minHeight: 54,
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
    height: 52,
    color: Colors.light.text,
    fontSize: 15,
  },
  hint: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 18,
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
});
