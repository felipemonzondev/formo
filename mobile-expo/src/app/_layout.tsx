
import { Stack, ThemeProvider, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider } from '@/contexts/auth-context';
import { Colors } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

const FormoTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.light.primary,
    background: Colors.light.background,
    card: Colors.light.backgroundElement,
    text: Colors.light.text,
    border: Colors.light.border,
    notification: Colors.light.accent,
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={FormoTheme}>
      <AuthProvider>
        <StatusBar style="dark" />

        <AnimatedSplashOverlay />

        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: Colors.light.background,
            },
            animation: 'slide_from_right',
            gestureEnabled: true,
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="auth" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="my-services" />
          <Stack.Screen name="service/[id]" />
          <Stack.Screen name="edit-service/[id]" />
          <Stack.Screen name="chat/[id]" />
        </Stack>
      </AuthProvider>
    </ThemeProvider>
  );
}
