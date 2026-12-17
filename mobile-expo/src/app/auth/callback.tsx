
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';

import { supabase } from '@/lib/supabase';
import FormoLogo from '@/components/formo-logo';
import { Colors } from '@/constants/theme';

export default function AuthCallbackScreen() {
  const url = Linking.useURL();
  const processed = useRef(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!url || processed.current) return;

    let mounted = true;
    processed.current = true;

    async function handleCallback() {
      try {
        setLoading(true);
        setError('');

        if (!url) {
          throw new Error('No se recibió el enlace de confirmación.');
        }

        const parsedUrl = new URL(url);
        const query = parsedUrl.searchParams;
        const hash = new URLSearchParams(
          parsedUrl.hash.replace(/^#/, ''),
        );

        const authError =
          query.get('error_description') ||
          hash.get('error_description');

        if (authError) {
          throw new Error(authError);
        }

        const code = query.get('code');

        const tokenHash =
          query.get('token_hash') || hash.get('token_hash');

        const accessToken =
          query.get('access_token') || hash.get('access_token');

        const refreshToken =
          query.get('refresh_token') || hash.get('refresh_token');

        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);

          if (exchangeError) throw exchangeError;
        } else if (accessToken && refreshToken) {
          const { error: sessionError } =
            await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });

          if (sessionError) throw sessionError;
        } else if (tokenHash) {
          const otpType = query.get('type') || hash.get('type');

          if (otpType !== 'email_change') {
            throw new Error(
              'El enlace no corresponde a una confirmación de cambio de correo.',
            );
          }

          const { error: verifyError } =
            await supabase.auth.verifyOtp({
              token_hash: tokenHash,
              type: 'email_change',
            });

          if (verifyError) throw verifyError;
        } else {
          throw new Error(
            'El enlace de confirmación no contiene los datos necesarios.',
          );
        }

        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError) throw userError;

        if (!userData.user?.email_confirmed_at) {
          throw new Error(
            'No pudimos confirmar tu correo electrónico.',
          );
        }

        const { error: refreshError } =
          await supabase.auth.refreshSession();

        if (refreshError) throw refreshError;

        const { data: refreshedUser, error: refreshedError } =
          await supabase.auth.getUser();

        if (refreshedError) throw refreshedError;

        if (refreshedUser.user?.is_anonymous) {
          throw new Error(
            'El correo fue confirmado, pero todavía no pudimos actualizar tu sesión.',
          );
        }

        if (mounted) {
          router.replace('/complete-registration');
        }
      } catch (err) {
        console.error('Error al confirmar el correo:', err);

        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudo confirmar el correo electrónico.',
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    handleCallback();

    return () => {
      mounted = false;
    };
  }, [url]);

  function returnToProfile() {
    router.replace('/(tabs)/profile');
  }

  return (
    <View style={styles.container}>
      <FormoLogo size={58} />

      {loading ? (
        <>
          <ActivityIndicator
            size="large"
            color={Colors.light.primary}
            style={styles.indicator}
          />

          <Text style={styles.title}>
            Verificando tu correo
          </Text>

          <Text style={styles.description}>
            Estamos confirmando tu dirección de correo electrónico.
          </Text>
        </>
      ) : error ? (
        <>
          <Text style={styles.title}>
            No pudimos confirmar tu correo
          </Text>

          <Text style={styles.description}>
            {error}
          </Text>

          <Pressable
            style={styles.button}
            onPress={returnToProfile}
          >
            <Text style={styles.buttonText}>
              Volver al perfil
            </Text>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  indicator: {
    marginTop: 38,
    marginBottom: 20,
  },
  title: {
    color: Colors.light.text,
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 34,
    marginBottom: 12,
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    maxWidth: 340,
  },
  button: {
    backgroundColor: Colors.light.primary,
    borderRadius: 15,
    paddingVertical: 16,
    paddingHorizontal: 28,
    marginTop: 28,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
