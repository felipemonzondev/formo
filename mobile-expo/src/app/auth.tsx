
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { useAuth } from '@/contexts/auth-context';
import { Colors } from '@/constants/theme';
import FormoLogo from '@/components/formo-logo';

export default function AuthScreen() {
  const { continueAsGuest } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGuestAccess() {
    try {
      setLoading(true);
      setError('');

      await continueAsGuest();
      router.replace('/(tabs)');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar como invitado.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <FormoLogo />
        </View>

        <Text style={styles.title}>
          Conectá con Formosa
        </Text>

        <Text style={styles.description}>
          Descubrí profesionales, encontrá servicios y creá nuevas
          oportunidades en tu comunidad.
        </Text>

        <View style={styles.actions}>
          <Pressable
            style={styles.primaryButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.primaryButtonText}>
              Iniciar sesión
            </Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.push('/register')}
          >
            <Text style={styles.secondaryButtonText}>
              Crear una cuenta
            </Text>
          </Pressable>

          <Pressable
            style={styles.guestButton}
            onPress={handleGuestAccess}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={Colors.light.primary} />
            ) : (
              <Text style={styles.guestButtonText}>
                Continuar como invitado
              </Text>
            )}
          </Pressable>
        </View>

        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : null}

        <Text style={styles.footer}>
          FORMO · Conectamos talentos. Impulsamos Formosa.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    padding: 28,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 42,
  },
  title: {
    color: Colors.light.text,
    fontSize: 29,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    marginBottom: 38,
  },
  actions: {
    width: '100%',
    gap: 14,
  },
  primaryButton: {
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    color: Colors.light.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  guestButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestButtonText: {
    color: Colors.light.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
  errorText: {
    color: Colors.light.danger,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 16,
  },
  footer: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 42,
  },
});
