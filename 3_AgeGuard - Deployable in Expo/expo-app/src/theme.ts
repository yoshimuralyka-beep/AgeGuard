import { Platform, ViewStyle } from 'react-native';

export const COLORS = {
  background: '#f8f9ff',
  surface: '#f8f9ff',
  surfaceBright: '#f8f9ff',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#eff4ff',
  surfaceContainer: '#e6eeff',
  surfaceContainerHigh: '#dde9ff',
  surfaceContainerHighest: '#d5e3fd',
  surfaceVariant: '#d5e3fd',
  surfaceDim: '#ccdbf4',

  primaryContainer: '#0e1c2f',
  headerBg: '#0b192c',
  inverseSurface: '#233144',
  onPrimary: '#ffffff',
  onPrimaryContainer: '#77849c',
  primaryFixed: '#d6e3fe',

  secondary: '#426086',
  onSecondary: '#ffffff',
  secondaryContainer: '#b3d1fd',
  onSecondaryContainer: '#3b5a7f',
  secondaryFixed: '#d3e4ff',

  onTertiaryContainer: '#0c9488',
  tertiaryFixed: '#89f5e7',
  tertiaryFixedDim: '#6bd8cb',
  onTertiaryFixed: '#00201d',

  onBackground: '#0d1c2f',
  onSurface: '#0d1c2f',
  onSurfaceVariant: '#44474c',
  outline: '#75777d',
  outlineVariant: '#c5c6cd',

  error: '#ba1a1a',
  onError: '#ffffff',
  errorContainer: '#ffdad6',
  onErrorContainer: '#93000a',

  emerald50: '#ecfdf5',
  emerald100: '#d1fae5',
  emerald200: '#a7f3d0',
  emerald400: '#34d399',
  emerald700: '#047857',
  emerald800: '#065f46',
  emerald900: '#064e3b',
  emerald950: '#022c22',

  amber50: '#fffbeb',
  amber100: '#fef3c7',
  amber200: '#fde68a',
  amber400: '#fbbf24',
  amber600: '#d97706',
  amber700: '#b45309',
  amber800: '#92400e',
  amber900: '#78350f',
  amber950: '#451a03',

  red50: '#fef2f2',
  red100: '#fee2e2',
  red200: '#fecaca',
  red300: '#fca5a5',
  red500: '#ef4444',
  red600: '#dc2626',
  red700: '#b91c1c',
  red800: '#991b1b',
  red900: '#7f1d1d',
  red950: '#450a0a',

  teal50: '#f0fdfa',
  teal100: '#ccfbf1',
  teal200: '#99f6e4',
  teal300: '#5eead4',
  teal400: '#2dd4bf',
  teal500: '#14b8a6',
  teal700: '#0f766e',
  teal800: '#115e59',
  teal900: '#134e4a',

  indigo50: '#eef2ff',
  indigo700: '#4338ca',
  blue50: '#eff6ff',
  blue700: '#1d4ed8',
  blue800: '#1e40af',
  purple50: '#faf5ff',
  purple700: '#7e22ce',

  slate50: '#f8fafc',
  slate100: '#f1f5f9',
  slate200: '#e2e8f0',
  slate300: '#cbd5e1',
  slate400: '#94a3b8',
  slate500: '#64748b',
  slate700: '#334155',
  slate900: '#0f172a',
};

export const FONTS = {
  displayBold: 'PlusJakartaSans_700Bold',
  displaySemiBold: 'PlusJakartaSans_600SemiBold',
  sansRegular: 'DMSans_400Regular',
  sansMedium: 'DMSans_500Medium',
  sansSemiBold: 'DMSans_600SemiBold',
  sansBold: 'DMSans_700Bold',
};

export const SHADOWS: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', ViewStyle> = {
  xs: Platform.select({
    ios: {
      shadowColor: '#0b192c',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 2,
    },
    default: {
      elevation: 1,
    },
  }) as ViewStyle,
  sm: Platform.select({
    ios: {
      shadowColor: '#0b192c',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
    },
    default: {
      elevation: 2,
    },
  }) as ViewStyle,
  md: Platform.select({
    ios: {
      shadowColor: '#0b192c',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 10,
    },
    default: {
      elevation: 4,
    },
  }) as ViewStyle,
  lg: Platform.select({
    ios: {
      shadowColor: '#0b192c',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 16,
    },
    default: {
      elevation: 8,
    },
  }) as ViewStyle,
  xl: Platform.select({
    ios: {
      shadowColor: '#0b192c',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.22,
      shadowRadius: 24,
    },
    default: {
      elevation: 12,
    },
  }) as ViewStyle,
};
