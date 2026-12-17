
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';

import { useAuth } from '@/contexts/auth-context';
import { Colors } from '@/constants/theme';

export const ONBOARDING_STORAGE_KEY = '@formo/onboarding-completed';

export default function InitialScreen() {
  const { session, loading, continueAsGuest } = useAuth();

  const guestAttempted = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (loading) return;

    let isMounted = true;

    async function checkInitialRoute() {
      try {
        const value = await AsyncStorage.getItem(
          ONBOARDING_STORAGE_KEY,
        );

        if (!isMounted) return;

        if (value !== 'true') {
          router.replace('/onboarding');
          return;
        }

        if (session) {
          router.replace('/(tabs)');
          return;
        }

        if (guestAttempted.current) return;

        guestAttempted.current = true;
        setError(null);

        await continueAsGuest();

        if (isMounted) {
          router.replace('/(tabs)');
        }
      } catch (err) {
        console.error('Error al iniciar FORMO:', err);

        guestAttempted.current = false;

        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudo iniciar FORMO. Revisá tu conexión.',
          );
        }
      }
    }

    checkInitialRoute();

    return () => {
      isMounted = false;
    };
  }, [loading, session, continueAsGuest, retry]);

  return (
    <View style={styles.container}>
      {error ? (
        <>
          <Text style={styles.errorTitle}>
            No pudimos iniciar FORMO
          </Text>

          <Text style={styles.errorText}>
            {error}
          </Text>

          <Pressable
            style={styles.button}
            onPress={() => setRetry((value) => value + 1)}
          >
            <Text style={styles.buttonText}>
              Reintentar
            </Text>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator
          size="large"
          color={Colors.light.primary}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  errorTitle: {
    color: Colors.light.text,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  errorText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  button: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
