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
  const processedUrl = useRef('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!url) {
      setLoading(false);
      setError(
        'No encontramos un enlace de confirmación o recuperación válido.',
      );
      return;
    }

    const callbackUrl = url;

    if (processedUrl.current === callbackUrl) return;

    let mounted = true;

    processedUrl.current = callbackUrl;

    async function handleCallback() {
      let authEvent: string | null = null;

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event) => {
        authEvent = event;
      });

      try {
        setLoading(true);
        setError('');

        const parsedUrl = new URL(callbackUrl);
        const query = parsedUrl.searchParams;
        const hash = new URLSearchParams(
          parsedUrl.hash.replace(/^#/, ''),
        );

        const authError =
          query.get('error_description') ||
          hash.get('error_description') ||
          query.get('error') ||
          hash.get('error');

        if (authError) {
          throw new Error(authError.replace(/\+/g, ' '));
        }

        const code = query.get('code');

        const tokenHash =
          query.get('token_hash') ||
          hash.get('token_hash');

        const accessToken =
          query.get('access_token') ||
          hash.get('access_token');

        const refreshToken =
          query.get('refresh_token') ||
          hash.get('refresh_token');

        const otpType =
          query.get('type') ||
          hash.get('type');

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
          if (
            otpType !== 'email_change' &&
            otpType !== 'signup' &&
            otpType !== 'recovery'
          ) {
            throw new Error(
              'El tipo de enlace no es válido o no está admitido.',
            );
          }

          const { error: verifyError } =
            await supabase.auth.verifyOtp({
              token_hash: tokenHash,
              type: otpType,
            });

          if (verifyError) throw verifyError;
        } else {
          throw new Error(
            'El enlace no contiene los datos necesarios. Solicitá uno nuevo.',
          );
        }

        const {
          data: userData,
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        const user = userData.user;

        if (!user) {
          throw new Error(
            'No pudimos recuperar tu cuenta. Iniciá sesión nuevamente.',
          );
        }

        if (!user.email_confirmed_at) {
          throw new Error(
            'Todavía no pudimos confirmar tu correo electrónico.',
          );
        }

        if (mounted) {
          const isPasswordRecovery =
            otpType === 'recovery' ||
            authEvent === 'PASSWORD_RECOVERY';

          if (isPasswordRecovery) {
            router.replace('/reset-password' as never);
          } else {
            router.replace('/complete-registration' as never);
          }
        }
      } catch (err) {
        console.error(
          'Error al procesar el enlace de autenticación:',
          err,
        );

        processedUrl.current = '';

        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudo procesar el enlace.',
          );
        }
      } finally {
        subscription.unsubscribe();

        if (mounted) {
          setLoading(false);
        }
      }
    }

    handleCallback();

    return () => {
      mounted = false;
    };
  }, [url, retryCount]);

  function retryConfirmation() {
    if (!url) {
      router.replace('/(tabs)/profile' as never);
      return;
    }

    processedUrl.current = '';
    setError('');
    setLoading(true);
    setRetryCount((previous) => previous + 1);
  }

  function returnToLogin() {
    router.replace('/login' as never);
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
            Verificando enlace
          </Text>

          <Text style={styles.description}>
            Estamos validando tu enlace de FORMO.
            Este proceso puede tardar unos segundos.
          </Text>
        </>
      ) : error ? (
        <>
          <Text style={styles.title}>
            No pudimos procesar el enlace
          </Text>

          <Text style={styles.description}>
            {error}
          </Text>

          <Pressable
            style={styles.button}
            onPress={retryConfirmation}
          >
            <Text style={styles.buttonText}>
              Reintentar
            </Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={returnToLogin}
          >
            <Text style={styles.secondaryButtonText}>
              Volver al inicio de sesión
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
    minWidth: 190,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 10,
  },
  secondaryButtonText: {
    color: Colors.light.primary,
    fontSize: 15,
    fontWeight: '700',
  },
});