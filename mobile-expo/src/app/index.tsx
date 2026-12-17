
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';

import { Colors } from '@/constants/theme';

export const ONBOARDING_STORAGE_KEY = '@formo/onboarding-completed';

export default function InitialScreen() {
  useEffect(() => {
    let isMounted = true;

    async function checkOnboarding() {
      let completed = false;

      try {
        const value = await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
        completed = value === 'true';
      } catch {
        completed = false;
      }

      if (!isMounted) return;

      if (completed) {
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding');
      }
    }

    checkOnboarding();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.light.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.background,
  },
});
