
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Colors } from '@/constants/theme';

export type ThemePreference = 'light' | 'dark' | 'system';

type ThemeContextValue = {
  preference: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  colors: (typeof Colors)['light'] | (typeof Colors)['dark'];
  setThemePreference: (preference: ThemePreference) => Promise<void>;
  loadingTheme: boolean;
};

const STORAGE_KEY = '@formo/theme-preference';

const ThemeContext = createContext<ThemeContextValue | undefined>(
  undefined,
);

export function AppThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const systemColorScheme = useColorScheme();

  const [preference, setPreference] =
    useState<ThemePreference>('system');

  const [loadingTheme, setLoadingTheme] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadPreference = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);

        if (
          stored === 'light' ||
          stored === 'dark' ||
          stored === 'system'
        ) {
          if (mounted) setPreference(stored);
        }
      } catch (error) {
        console.error('Error cargando preferencia de tema:', error);
      } finally {
        if (mounted) setLoadingTheme(false);
      }
    };

    void loadPreference();

    return () => {
      mounted = false;
    };
  }, []);

  const setThemePreference = useCallback(
    async (nextPreference: ThemePreference) => {
      setPreference(nextPreference);

      try {
        await AsyncStorage.setItem(STORAGE_KEY, nextPreference);
      } catch (error) {
        console.error('Error guardando preferencia de tema:', error);
        throw error;
      }
    },
    [],
  );

  const resolvedTheme =
    preference === 'system'
      ? systemColorScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;

  const colors = Colors[resolvedTheme];

  const navigationTheme = useMemo(() => {
    const baseTheme =
      resolvedTheme === 'dark' ? DarkTheme : DefaultTheme;

    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.backgroundElement,
        text: colors.text,
        border: colors.border,
        notification: colors.accent,
      },
    };
  }, [resolvedTheme, colors]);

  const value = useMemo(
    () => ({
      preference,
      resolvedTheme,
      colors,
      setThemePreference,
      loadingTheme,
    }),
    [
      preference,
      resolvedTheme,
      colors,
      setThemePreference,
      loadingTheme,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>
      <ThemeProvider value={navigationTheme}>
        <StatusBar
          style={resolvedTheme === 'dark' ? 'light' : 'dark'}
        />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      'useAppTheme debe utilizarse dentro de AppThemeProvider.',
    );
  }

  return context;
}
