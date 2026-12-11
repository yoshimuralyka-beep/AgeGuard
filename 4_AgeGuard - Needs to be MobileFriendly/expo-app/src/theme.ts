import { Platform, TextStyle, ViewStyle } from 'react-native';

export const COLORS = {
  // Core AgeGuard Brand & Surfaces
  primary: '#23466D',
  primaryDark: '#1A3554',
  primarySoft: '#EAF0F6',
  secondary: '#70B7AA',
  secondaryDeep: '#1F6E61', // Accessible AA contrast on light surfaces

  background: '#F7F9FC',
  surface: '#FFFFFF',
  surfaceSubtle: '#EFF4F9',
  surfaceBright: '#F7F9FC',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#EFF4F9',
  surfaceContainer: '#E5EAF0',
  surfaceContainerHigh: '#DCE4EE',
  surfaceContainerHighest: '#D1DCE9',
  surfaceVariant: '#E5EAF0',
  surfaceDim: '#D8E1EC',

  primaryContainer: '#23466D',
  headerBg: '#23466D',
  inverseSurface: '#1A3554',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#D6E3F0',
  primaryFixed: '#DCE7F3',

  onSecondary: '#FFFFFF',
  secondaryContainer: '#DDF2EE',
  onSecondaryContainer: '#1F6E61',
  secondaryFixed: '#DCE7F3',

  onTertiaryContainer: '#1F6E61',
  tertiaryFixed: '#DDF2EE',
  tertiaryFixedDim: '#70B7AA',
  onTertiaryFixed: '#123B34',

  // Typography & Borders
  textPrimary: '#293746',
  textSecondary: '#5B6978',
  textMuted: '#788695',
  onBackground: '#293746',
  onSurface: '#293746',
  onSurfaceVariant: '#5B6978',
  outline: '#788695',
  outlineVariant: '#E5EAF0',
  border: '#E5EAF0',

  // Semantic Accents
  success: '#36866B',
  successBg: '#EAF5F1',
  successBorder: '#B8DFD1',

  warning: '#C58A35',
  warningBg: '#FDF5E7',
  warningBorder: '#F0D5A6',

  error: '#C65B5B',
  errorBg: '#FCEEEE',
  errorBorder: '#EDC1C1',
  onError: '#FFFFFF',
  errorContainer: '#FCEEEE',
  onErrorContainer: '#8E3333',

  // Compatibility Aliases mapped cleanly into calming palette
  emerald50: '#EAF5F1',
  emerald100: '#D4ECE3',
  emerald200: '#B8DFD1',
  emerald400: '#70B7AA',
  emerald700: '#36866B',
  emerald800: '#2A6B55',
  emerald900: '#1D4D3D',
  emerald950: '#14372B',

  amber50: '#FDF5E7',
  amber100: '#FAE8C8',
  amber200: '#F0D5A6',
  amber400: '#D99F4C',
  amber600: '#C58A35',
  amber700: '#9E6B22',
  amber800: '#7C5218',
  amber900: '#5C3C10',
  amber950: '#3E2708',

  red50: '#FCEEEE',
  red100: '#F8D8D8',
  red200: '#EDC1C1',
  red300: '#DF9B9B',
  red500: '#C65B5B',
  red600: '#B54848',
  red700: '#9B3838',
  red800: '#822C2C',
  red900: '#682222',
  red950: '#491515',

  teal50: '#EEF8F6',
  teal100: '#D6EFEA',
  teal200: '#B0DFD7',
  teal300: '#88CEC2',
  teal400: '#70B7AA',
  teal500: '#4EA092',
  teal700: '#1F6E61',
  teal800: '#18564C',
  teal900: '#113E37',

  indigo50: '#EEF3FA',
  indigo700: '#23466D',
  blue50: '#EFF4F9',
  blue700: '#23466D',
  blue800: '#1A3554',
  purple50: '#F3F2FA',
  purple700: '#514A8A',

  slate50: '#F7F9FC',
  slate100: '#EFF4F9',
  slate200: '#E5EAF0',
  slate300: '#CED7E2',
  slate400: '#9AA7B5',
  slate500: '#788695',
  slate700: '#4A5968',
  slate900: '#293746',
};

export const FONTS = {
  displayBold: 'PlusJakartaSans_700Bold',
  displaySemiBold: 'PlusJakartaSans_600SemiBold',
  sansRegular: 'DMSans_400Regular',
  sansMedium: 'DMSans_500Medium',
  sansSemiBold: 'DMSans_600SemiBold',
  sansBold: 'DMSans_700Bold',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
};

export const TYPOGRAPHY: Record<
  | 'pageTitle'
  | 'sectionHeading'
  | 'cardTitle'
  | 'body'
  | 'secondary'
  | 'label'
  | 'button'
  | 'navLabel',
  TextStyle
> = {
  pageTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 24,
    lineHeight: 30,
    color: COLORS.textPrimary,
  },
  sectionHeading: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    lineHeight: 23,
    color: COLORS.textPrimary,
  },
  cardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  body: {
    fontFamily: FONTS.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  secondary: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textPrimary,
  },
  button: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
    color: '#FFFFFF',
  },
  navLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    lineHeight: 15,
  },
};

export const SHADOWS: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', ViewStyle> = {
  xs: Platform.select({
    ios: {
      shadowColor: '#23466D',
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
      shadowColor: '#23466D',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    default: {
      elevation: 2,
    },
  }) as ViewStyle,
  md: Platform.select({
    ios: {
      shadowColor: '#23466D',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.09,
      shadowRadius: 12,
    },
    default: {
      elevation: 4,
    },
  }) as ViewStyle,
  lg: Platform.select({
    ios: {
      shadowColor: '#23466D',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 18,
    },
    default: {
      elevation: 8,
    },
  }) as ViewStyle,
  xl: Platform.select({
    ios: {
      shadowColor: '#23466D',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.18,
      shadowRadius: 24,
    },
    default: {
      elevation: 12,
    },
  }) as ViewStyle,
};

export const CARD_STYLES: Record<'base' | 'subtle', ViewStyle> = {
  base: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  subtle: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
};

export const BUTTON_STYLES: Record<
  'primary' | 'secondary' | 'outline' | 'danger' | 'ghost',
  ViewStyle
> = {
  primary: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.sm,
  },
  secondary: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  outline: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  danger: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.error,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ghost: {
    minHeight: 44,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
};

export const INPUT_STYLES: Record<'box' | 'boxError' | 'text', ViewStyle | TextStyle> = {
  box: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  boxError: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1.5,
    borderColor: COLORS.error,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  text: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    paddingVertical: 10,
  },
};

export const MODAL_STYLES: Record<'backdrop' | 'card' | 'sheet', ViewStyle> = {
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(35, 70, 109, 0.56)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xxl,
    borderTopRightRadius: RADII.xxl,
    padding: SPACING.xl,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.xl,
  },
};
