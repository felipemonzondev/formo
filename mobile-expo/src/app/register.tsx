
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

export default function RegisterScreen() {
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Completá todos los campos.');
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

      await register(name, email, password);
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo crear la cuenta.',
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
          <FormoLogo size={48} />

          {success ? (
            <View style={styles.successContainer}>
              <Text style={styles.successTitle}>
                ¡Ya casi estás!
              </Text>
              <Text style={styles.description}>
                Creamos tu solicitud de registro. Revisá tu correo
                electrónico para confirmar tu cuenta y poder iniciar
                sesión en FORMO.
              </Text>

              <Pressable
                style={styles.primaryButton}
                onPress={() => router.replace('/login')}
              >
                <Text style={styles.primaryButtonText}>
                  Ir a iniciar sesión
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={styles.title}>Creá tu cuenta</Text>
              <Text style={styles.description}>
                Sumate a la comunidad que conecta servicios y
                oportunidades en Formosa.
              </Text>

              <View style={styles.form}>
                <Text style={styles.label}>Nombre completo</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Tu nombre"
                  placeholderTextColor="#94A3B8"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  autoComplete="name"
                />

                <Text style={styles.label}>Correo electrónico</Text>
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
                />

                <Text style={styles.label}>Contraseña</Text>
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

                <Text style={styles.label}>Repetir contraseña</Text>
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

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <Pressable
                  style={[styles.primaryButton, loading && styles.disabled]}
                  onPress={handleRegister}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Crear cuenta
                    </Text>
                  )}
                </Pressable>
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>¿Ya tenés una cuenta?</Text>
                <Pressable onPress={() => router.push('/login')}>
                  <Text style={styles.link}>Iniciar sesión</Text>
                </Pressable>
              </View>
            </>
          )}

          <Pressable
            style={styles.backButton}
            onPress={() => router.replace('/auth')}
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 26,
  },
  footerText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
  },
  link: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  successContainer: {
    marginTop: 38,
  },
  successTitle: {
    color: Colors.light.text,
    fontSize: 27,
    fontWeight: '800',
    marginBottom: 12,
  },
  backButton: {
    alignSelf: 'center',
    padding: 16,
    marginTop: 16,
  },
  backText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
