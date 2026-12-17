
import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#172B4D',
    background: '#F4F6FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E8EEFA',
    textSecondary: '#64748B',
    primary: '#2864DC',
    border: '#E2E8F0',
  },
  dark: {
    text: '#FFFFFF',
    background: '#101827',
    backgroundElement: '#172B4D',
    backgroundSelected: '#263B5C',
    textSecondary: '#B0BCD0',
    primary: '#5B8DEF',
    border: '#33445F',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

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

export const BottomTabInset = Platform.select({
  ios: 50,
  android: 80,
}) ?? 0;

export const MaxContentWidth = 800;

