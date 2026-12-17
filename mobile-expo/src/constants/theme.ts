
import '@/global.css';

import { Platform } from 'react-native';

export const Brand = {
  name: 'FORMO',
  primary: '#245BDB',
  navy: '#142B4A',
  turquoise: '#19B8B0',
  background: '#F4F7FC',
  white: '#FFFFFF',
} as const;

export const Colors = {
  light: {
    text: Brand.navy,
    background: Brand.background,
    backgroundElement: Brand.white,
    backgroundSelected: '#E8EFFD',
    textSecondary: '#64748B',
    primary: Brand.primary,
    accent: Brand.turquoise,
    border: '#E2E8F0',
    success: '#15966B',
    danger: '#DC4C4C',
  },
  dark: {
    text: '#F8FAFC',
    background: '#101C30',
    backgroundElement: '#172B45',
    backgroundSelected: '#263D5F',
    textSecondary: '#A9B8CC',
    primary: '#6F98F5',
    accent: '#35C9C0',
    border: '#33465F',
    success: '#45C99A',
    danger: '#F07878',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light &
  keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  small: 8,
  medium: 14,
  large: 20,
  extraLarge: 28,
  full: 999,
} as const;

export const BottomTabInset = Platform.select({
  ios: 50,
  android: 80,
}) ?? 0;

export const MaxContentWidth = 800;
