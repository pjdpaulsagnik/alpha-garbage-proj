import { MD3LightTheme } from 'react-native-paper';

export const colors = {
  primary: '#1A237E',
  primaryDark: '#0D1642',
  primaryLight: '#3949AB',
  accent: '#2E7D32',
  white: '#FFFFFF',
  offWhite: '#FAFAFA',
  surface: '#FFFFFF',
  textPrimary: '#1A1A1A',
  textSecondary: '#5C5C5C',
  textMuted: '#757575',
  border: '#E0E0E0',
  success: '#2E7D32',
  error: '#C62828',
  saffron: '#FF9933',
  green: '#138808',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  label: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textMuted,
    letterSpacing: 0.4,
    textTransform: 'uppercase' as const,
  },
  body: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.textPrimary,
  },
} as const;

export const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    onPrimary: colors.white,
    primaryContainer: '#E8EAF6',
    onPrimaryContainer: colors.primaryDark,
    secondary: colors.primaryLight,
    background: colors.white,
    surface: colors.surface,
    error: colors.error,
  },
};
