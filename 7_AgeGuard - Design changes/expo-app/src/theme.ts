import { Platform, TextStyle, ViewStyle } from 'react-native';

export const COLORS = {
  // Core 4-Color Claymorphism Palette
  blushWhite: '#FFF5F5',
  peachClay: '#F7D6D0',
  dustyRose: '#E2B4BD',
  softCharcoal: '#4A4A4A',

  // Primary Brand & Interactive Hierarchy
  primary: '#4A4A4A', // Soft Charcoal primary CTA / strong ink
  primaryDark: '#363636',
  primarySoft: '#F7D6D0', // Peach Clay container
  primaryFixed: '#F4DCE1', // Dusty Rose tint

  lavender: '#E2B4BD', // Dusty Rose primary accent (compat key)
  lavenderSoft: '#F4DCE1',
  lavenderBorder: '#E6C3CA',
  lavenderDeep: '#7E414E', // Deep Dusty Rose accessible ink

  terracotta: '#E2B4BD', // Dusty Rose accent (compat key)
  terracottaSoft: '#F7D6D0',
  terracottaBorder: '#E6C3CA',
  terracottaDeep: '#7E414E',
  terracottaSolid: '#7E414E',

  sage: '#F7D6D0', // Peach Clay positive surface (compat key)
  sageSoft: '#FBEAE6',
  sageBorder: '#EED3CE',
  sageDeep: '#4A4A4A',
  sageSolid: '#4A4A4A',

  secondary: '#E2B4BD',
  secondaryDeep: '#7E414E',

  // Claymorphism Light Airy Surfaces
  background: '#FFF5F5', // Blush White
  surface: '#FFFAFA', // Sculpted bright clay card
  surfaceSubtle: '#FBEAE6', // Soft Blush-Peach inner container
  surfaceBright: '#FFF5F5',
  surfaceContainerLowest: '#FFFAFA',
  surfaceContainerLow: '#FBEAE6',
  surfaceContainer: '#F7D6D0', // Peach Clay
  surfaceContainerHigh: '#F2C7C0',
  surfaceContainerHighest: '#E2B4BD',
  surfaceVariant: '#F7D6D0',
  surfaceDim: '#ECC5BF',

  primaryContainer: '#F7D6D0',
  headerBg: '#FFF5F5',
  inverseSurface: '#4A4A4A',
  onPrimary: '#FFF5F5',
  onPrimaryContainer: '#4A4A4A',

  onSecondary: '#4A4A4A',
  secondaryContainer: '#F7D6D0',
  onSecondaryContainer: '#4A4A4A',
  secondaryFixed: '#F4DCE1',

  onTertiaryContainer: '#4A4A4A',
  tertiaryFixed: '#FBEAE6',
  tertiaryFixedDim: '#E2B4BD',
  onTertiaryFixed: '#4A4A4A',

  // Soft Charcoal Typography & Clay Borders
  textPrimary: '#4A4A4A',
  textSecondary: '#665E60',
  textMuted: '#766D70',
  onBackground: '#4A4A4A',
  onSurface: '#4A4A4A',
  onSurfaceVariant: '#665E60',
  outline: '#C98F9B',
  outlineVariant: '#EED3CE',
  border: '#EED3CE',
  clayHighlight: 'rgba(255, 255, 255, 0.92)',
  clayBottomRim: '#E6C3CA',

  // Semantic Statuses Strictly Derived from the 4 Colors
  success: '#4A4A4A',
  successSolid: '#4A4A4A',
  successBg: '#F7D6D0',
  successBorder: '#E6C3CA',

  warning: '#7E414E',
  warningDeep: '#66333D',
  warningBg: '#F4DCE1',
  warningBorder: '#E2B4BD',

  error: '#7E414E',
  errorDeep: '#66333D',
  errorBg: '#F4DCE1',
  errorBorder: '#E2B4BD',
  onError: '#FFF5F5',
  errorContainer: '#F4DCE1',
  onErrorContainer: '#66333D',

  // Compatibility Aliases Harmonized into 4-Color Claymorphism
  emerald50: '#FBEAE6',
  emerald100: '#F7D6D0',
  emerald200: '#EED3CE',
  emerald400: '#E2B4BD',
  emerald700: '#4A4A4A',
  emerald800: '#4A4A4A',
  emerald900: '#363636',
  emerald950: '#363636',

  amber50: '#FBEAE6',
  amber100: '#F4DCE1',
  amber200: '#E2B4BD',
  amber400: '#E2B4BD',
  amber600: '#7E414E',
  amber700: '#7E414E',
  amber800: '#66333D',
  amber900: '#4A4A4A',
  amber950: '#363636',

  red50: '#F4DCE1',
  red100: '#EED0D6',
  red200: '#E2B4BD',
  red300: '#C98F9B',
  red500: '#7E414E',
  red600: '#7E414E',
  red700: '#66333D',
  red800: '#66333D',
  red900: '#4A4A4A',
  red950: '#363636',

  teal50: '#FBEAE6',
  teal100: '#F7D6D0',
  teal200: '#EED3CE',
  teal300: '#E2B4BD',
  teal400: '#E2B4BD',
  teal500: '#7E414E',
  teal700: '#4A4A4A',
  teal800: '#4A4A4A',
  teal900: '#363636',

  indigo50: '#F4DCE1',
  indigo700: '#4A4A4A',
  blue50: '#FBEAE6',
  blue700: '#4A4A4A',
  blue800: '#363636',
  purple50: '#F4DCE1',
  purple700: '#7E414E',

  slate50: '#FFF5F5',
  slate100: '#FBEAE6',
  slate200: '#EED3CE',
  slate300: '#E2B4BD',
  slate400: '#766D70',
  slate500: '#766D70',
  slate700: '#665E60',
  slate900: '#4A4A4A',
};

export const FONTS = {
  displayBold: 'PlusJakartaSans_700Bold',
  displaySemiBold: 'PlusJakartaSans_600SemiBold',
  sansRegular: 'DMSans_400Regular',
  sansMedium: 'DMSans_500Medium',
  sansSemiBold: 'DMSans_600SemiBold',
  sansBold: 'DMSans_700Bold',
};

// Strict 1:2 progression + 4 core spacing steps
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 24,
  xxxl: 32,
};

// Soft rounded Claymorphism radii (4 core steps + pill)
export const RADII = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  xxl: 24,
  pill: 999,
};

export const MOTION = {
  fast: 150,
  normal: 220,
  slow: 300,
};

// Typography hierarchy where headings are >= 1.5x paired body/subtext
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
    fontSize: 26,
    lineHeight: 32,
    color: COLORS.textPrimary,
  },
  sectionHeading: {
    fontFamily: FONTS.displayBold,
    fontSize: 21,
    lineHeight: 27,
    color: COLORS.textPrimary,
  },
  cardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
    lineHeight: 24,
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
    fontSize: 13,
    lineHeight: 19,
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
    color: '#FFF5F5',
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
      shadowColor: '#8F6A70',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 5,
    },
    default: {
      elevation: 2,
    },
  }) as ViewStyle,
  sm: Platform.select({
    ios: {
      shadowColor: '#8F6A70',
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.11,
      shadowRadius: 10,
    },
    default: {
      elevation: 3,
    },
  }) as ViewStyle,
  md: Platform.select({
    ios: {
      shadowColor: '#8F6A70',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 16,
    },
    default: {
      elevation: 5,
    },
  }) as ViewStyle,
  lg: Platform.select({
    ios: {
      shadowColor: '#8F6A70',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.16,
      shadowRadius: 22,
    },
    default: {
      elevation: 8,
    },
  }) as ViewStyle,
  xl: Platform.select({
    ios: {
      shadowColor: '#6D4D54',
      shadowOffset: { width: 0, height: 16 },
      shadowOpacity: 0.2,
      shadowRadius: 28,
    },
    default: {
      elevation: 12,
    },
  }) as ViewStyle,
};

export const CARD_STYLES: Record<'base' | 'subtle' | 'peach' | 'rose', ViewStyle> = {
  base: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 18,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#F3DFDA',
    borderBottomColor: '#E9C6C0',
    ...SHADOWS.sm,
  },
  subtle: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1,
    borderBottomWidth: 2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#EED3CE',
    borderBottomColor: '#E6C3CA',
    ...SHADOWS.xs,
  },
  peach: {
    backgroundColor: COLORS.peachClay,
    borderRadius: RADII.lg,
    padding: 18,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFF8F7',
    borderLeftColor: '#FFF8F7',
    borderRightColor: '#ECC2BA',
    borderBottomColor: '#DFAFA9',
    ...SHADOWS.md,
  },
  rose: {
    backgroundColor: COLORS.dustyRose,
    borderRadius: RADII.lg,
    padding: 18,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#F8E3E7',
    borderLeftColor: '#F8E3E7',
    borderRightColor: '#CFA0A9',
    borderBottomColor: '#C28F99',
    ...SHADOWS.sm,
  },
};

export const BUTTON_STYLES: Record<
  'primary' | 'secondary' | 'outline' | 'danger' | 'ghost',
  ViewStyle
> = {
  primary: {
    minHeight: 50,
    borderRadius: RADII.md,
    backgroundColor: COLORS.softCharcoal,
    borderTopWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#666666',
    borderBottomColor: '#2E2E2E',
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.sm,
  },
  secondary: {
    minHeight: 50,
    borderRadius: RADII.md,
    backgroundColor: COLORS.dustyRose,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#F7E2E6',
    borderLeftColor: '#F7E2E6',
    borderRightColor: '#CFA0A9',
    borderBottomColor: '#C28F99',
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.xs,
  },
  outline: {
    minHeight: 50,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#EED3CE',
    borderBottomColor: '#E2B4BD',
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.xs,
  },
  danger: {
    minHeight: 50,
    borderRadius: RADII.md,
    backgroundColor: COLORS.error,
    borderTopWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#9B5866',
    borderBottomColor: '#5B2B35',
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.sm,
  },
  ghost: {
    minHeight: 46,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
};

export const INPUT_STYLES: Record<'box' | 'boxFocused' | 'boxError' | 'text', ViewStyle | TextStyle> = {
  box: {
    minHeight: 50,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderTopColor: '#E6C6C1',
    borderLeftColor: '#E6C6C1',
    borderRightColor: '#FFFFFF',
    borderBottomColor: '#FFFFFF',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  boxFocused: {
    minHeight: 50,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.dustyRose,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...SHADOWS.xs,
  },
  boxError: {
    minHeight: 50,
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
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 10,
  },
};

export const MODAL_STYLES: Record<'backdrop' | 'card' | 'sheet', ViewStyle> = {
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 74, 74, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.blushWhite,
    borderRadius: RADII.lg,
    padding: 20,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#EED3CE',
    borderBottomColor: '#E2B4BD',
    ...SHADOWS.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: COLORS.blushWhite,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    padding: 20,
    borderTopWidth: 2,
    borderColor: '#FFFFFF',
    ...SHADOWS.xl,
  },
};

export type ClayIconTone =
  | 'primary'
  | 'navSelected'
  | 'navIdle'
  | 'lavender'
  | 'sage'
  | 'terracotta'
  | 'blocked'
  | 'charcoal'
  | 'onDark'
  | 'onDarkAccent'
  | 'disabled';

export const ICON_TONES: Record<
  ClayIconTone,
  { icon: string; bg: string; border: string; text: string }
> = {
  primary: {
    icon: '#4A4A4A',
    bg: '#F7D6D0',
    border: '#E6C3CA',
    text: '#4A4A4A',
  },
  navSelected: {
    icon: '#4A4A4A',
    bg: '#E2B4BD',
    border: '#CFA0A9',
    text: '#4A4A4A',
  },
  navIdle: {
    icon: '#665E60',
    bg: 'transparent',
    border: 'transparent',
    text: '#665E60',
  },
  lavender: {
    icon: '#4A4A4A',
    bg: '#F4DCE1',
    border: '#E2B4BD',
    text: '#4A4A4A',
  },
  sage: {
    icon: '#4A4A4A',
    bg: '#F7D6D0',
    border: '#EED3CE',
    text: '#4A4A4A',
  },
  terracotta: {
    icon: '#7E414E',
    bg: '#F4DCE1',
    border: '#E2B4BD',
    text: '#7E414E',
  },
  blocked: {
    icon: '#66333D',
    bg: '#EED0D6',
    border: '#E2B4BD',
    text: '#66333D',
  },
  charcoal: {
    icon: '#4A4A4A',
    bg: '#FBEAE6',
    border: '#EED3CE',
    text: '#4A4A4A',
  },
  onDark: {
    icon: '#FFF5F5',
    bg: 'rgba(247, 214, 208, 0.22)',
    border: 'rgba(226, 180, 189, 0.45)',
    text: '#FFF5F5',
  },
  onDarkAccent: {
    icon: '#F7D6D0',
    bg: 'rgba(226, 180, 189, 0.25)',
    border: 'rgba(247, 214, 208, 0.45)',
    text: '#FFF5F5',
  },
  disabled: {
    icon: '#766D70',
    bg: '#FBEAE6',
    border: '#EED3CE',
    text: '#766D70',
  },
};
