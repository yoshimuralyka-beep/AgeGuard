import { Platform, TextStyle, ViewStyle } from 'react-native';

export const COLORS = {
  // Core 4-Color Official Soft-Clay Palette
  blushWhite: '#FFF5F5', // Main background
  peachClay: '#F7D6D0', // Secondary surfaces & warm clay highlights
  dustyRose: '#E2B4BD', // Primary accent, active trims & soft rims
  softCharcoal: '#4A4A4A', // Main text, icons & primary high-contrast actions

  // Accessible Variations Derived Strictly from the 4 Official Colors
  charcoalDeep: '#363636',
  charcoalMuted: '#645A5C', // >= 4.6:1 on #F7D6D0, >= 6.0:1 on #FFF5F5
  charcoalSubtle: '#766B6D', // >= 4.8:1 on #FFF5F5
  peachSoft: '#FDF0EE',
  peachBorder: '#E8C2BA',
  peachDeep: '#EFC3BA',
  roseDeep: '#8B4D59', // High-contrast Dusty Rose ink
  roseSoft: '#F9E8EB',
  dustyRoseSoft: '#F9E8EB',
  roseBorder: '#E5BFC6',
  dangerRose: '#9E404E',
  dangerSoft: '#FBEAED',
  dangerBorder: '#E2B4BD',

  // Semantic Aliases
  berryPrimary: '#4A4A4A',
  berryLight: '#645A5C',
  berryDark: '#363636',
  rubyDanger: '#9E404E',
  accent: '#E2B4BD',
  accentInk: '#4A4A4A',
  accentSoft: '#FDF0EE',
  accentClay: '#F7D6D0',
  accentBorder: '#E5BFC6',

  primary: '#4A4A4A',
  primaryDark: '#363636',
  primarySoft: '#F7D6D0',
  primaryFixed: '#FDF0EE',

  lavender: '#F7D6D0',
  lavenderSoft: '#FDF0EE',
  lavenderBorder: '#EED8DC',
  lavenderDeep: '#4A4A4A',

  terracotta: '#E2B4BD',
  terracottaSoft: '#FDF0EE',
  terracottaBorder: '#E2B4BD',
  terracottaDeep: '#8B4D59',
  terracottaSolid: '#8B4D59',

  sage: '#F7D6D0',
  sageSoft: '#FDF0EE',
  sageBorder: '#EED8DC',
  sageDeep: '#4A4A4A',
  sageSolid: '#4A4A4A',

  secondary: '#E2B4BD',
  secondaryDeep: '#4A4A4A',

  // Surfaces & Canvas
  background: '#FFF5F5',
  surface: '#FFFFFF',
  surfaceSubtle: '#FDF0EE',
  surfaceBright: '#FFF5F5',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#FDF0EE',
  surfaceContainer: '#F7D6D0',
  surfaceContainerHigh: '#F2CAC3',
  surfaceContainerHighest: '#E2B4BD',
  surfaceVariant: '#F7D6D0',
  surfaceDim: '#EED8DC',

  primaryContainer: '#F7D6D0',
  headerBg: '#FFF5F5',
  inverseSurface: '#4A4A4A',
  onPrimary: '#FFF5F5',
  onPrimaryContainer: '#4A4A4A',

  onSecondary: '#4A4A4A',
  secondaryContainer: '#F7D6D0',
  onSecondaryContainer: '#4A4A4A',
  secondaryFixed: '#FDF0EE',

  onTertiaryContainer: '#4A4A4A',
  tertiaryFixed: '#FDF0EE',
  tertiaryFixedDim: '#E2B4BD',
  onTertiaryFixed: '#4A4A4A',

  // Typography & Borders
  textPrimary: '#4A4A4A',
  textSecondary: '#645A5C',
  textMuted: '#766B6D',
  onBackground: '#4A4A4A',
  onSurface: '#4A4A4A',
  onSurfaceVariant: '#645A5C',
  outline: '#E2B4BD',
  outlineVariant: '#EED8DC',
  border: '#EED8DC',
  hairline: '#F2E1E4',
  clayHighlight: 'rgba(255, 255, 255, 0.92)',
  clayBottomRim: '#E5BFC6',

  // Statuses
  success: '#4A4A4A',
  successSolid: '#4A4A4A',
  successBg: '#FDF0EE',
  successBorder: '#E5BFC6',

  warning: '#8B4D59',
  warningDeep: '#7A3E4A',
  warningBg: '#FDF0EE',
  warningBorder: '#E2B4BD',

  error: '#9E404E',
  errorDeep: '#84313E',
  errorBg: '#FBEAED',
  errorBorder: '#E2B4BD',
  onError: '#FFF5F5',
  errorContainer: '#FBEAED',
  onErrorContainer: '#84313E',

  // Legacy Harmonized Aliases
  emerald50: '#FFF5F5',
  emerald100: '#F7D6D0',
  emerald200: '#EED8DC',
  emerald400: '#E2B4BD',
  emerald700: '#4A4A4A',
  emerald800: '#4A4A4A',
  emerald900: '#363636',
  emerald950: '#363636',

  amber50: '#FFF5F5',
  amber100: '#FDF0EE',
  amber200: '#E2B4BD',
  amber400: '#E2B4BD',
  amber600: '#8B4D59',
  amber700: '#8B4D59',
  amber800: '#7A3E4A',
  amber900: '#4A4A4A',
  amber950: '#363636',

  red50: '#FDF0EE',
  red100: '#FBEAED',
  red200: '#E2B4BD',
  red300: '#E2B4BD',
  red500: '#9E404E',
  red600: '#9E404E',
  red700: '#84313E',
  red800: '#84313E',
  red900: '#4A4A4A',
  red950: '#363636',

  teal50: '#FFF5F5',
  teal100: '#F7D6D0',
  teal200: '#EED8DC',
  teal300: '#E2B4BD',
  teal400: '#E2B4BD',
  teal500: '#4A4A4A',
  teal700: '#4A4A4A',
  teal800: '#4A4A4A',
  teal900: '#363636',

  indigo50: '#FDF0EE',
  indigo700: '#4A4A4A',
  blue50: '#FFF5F5',
  blue700: '#4A4A4A',
  blue800: '#363636',
  purple50: '#FDF0EE',
  purple700: '#4A4A4A',

  slate50: '#FFF5F5',
  slate100: '#FDF0EE',
  slate200: '#EED8DC',
  slate300: '#E2B4BD',
  slate400: '#766B6D',
  slate500: '#766B6D',
  slate700: '#645A5C',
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

// Consistent 1:2 progression spacing scale
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  xxxl: 48,
};

export const RADII = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  pill: 999,
};

export const MOTION = {
  fast: 150,
  normal: 220,
  slow: 290,
};

// Clear hierarchy with >= 10% separation across distinct text roles
export const TYPOGRAPHY: Record<
  | 'pageTitle'
  | 'sectionHeading'
  | 'cardTitle'
  | 'body'
  | 'secondary'
  | 'label'
  | 'caption'
  | 'button'
  | 'navLabel',
  TextStyle
> = {
  pageTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.3,
    color: COLORS.textPrimary,
  },
  sectionHeading: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.2,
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
  caption: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.textMuted,
  },
  button: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
    color: COLORS.onPrimary,
  },
  navLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    lineHeight: 14,
  },
};

export const SHADOWS: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', ViewStyle> = {
  xs: Platform.select({
    ios: {
      shadowColor: '#4A4A4A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
    },
    default: {
      elevation: 1,
    },
  }) as ViewStyle,
  sm: Platform.select({
    ios: {
      shadowColor: '#4A4A4A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.07,
      shadowRadius: 10,
    },
    default: {
      elevation: 2,
    },
  }) as ViewStyle,
  md: Platform.select({
    ios: {
      shadowColor: '#4A4A4A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.09,
      shadowRadius: 14,
    },
    default: {
      elevation: 4,
    },
  }) as ViewStyle,
  lg: Platform.select({
    ios: {
      shadowColor: '#4A4A4A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.11,
      shadowRadius: 18,
    },
    default: {
      elevation: 6,
    },
  }) as ViewStyle,
  xl: Platform.select({
    ios: {
      shadowColor: '#4A4A4A',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
    },
    default: {
      elevation: 8,
    },
  }) as ViewStyle,
};

// Refined Soft-Clay Card System: selective elevation, gentle inner/outer rims, zero visual clutter
export const CARD_STYLES: Record<
  'base' | 'subtle' | 'peach' | 'rose' | 'accent' | 'danger',
  ViewStyle
> = {
  base: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
    ...SHADOWS.xs,
  },
  subtle: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.hairline,
  },
  peach: {
    backgroundColor: COLORS.peachClay,
    borderRadius: RADII.lg,
    padding: SPACING.md + 2,
    borderWidth: 1,
    borderColor: COLORS.peachBorder,
    borderTopColor: 'rgba(255, 255, 255, 0.72)',
    borderBottomWidth: 2,
    borderBottomColor: '#E3B9B1',
    ...SHADOWS.sm,
  },
  rose: {
    backgroundColor: COLORS.roseSoft,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
  accent: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
  danger: {
    backgroundColor: COLORS.errorBg,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
};

export const BUTTON_STYLES: Record<
  'primary' | 'secondary' | 'accent' | 'outline' | 'danger' | 'ghost' | 'fab',
  ViewStyle
> = {
  primary: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.softCharcoal,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.sm,
  },
  secondary: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: COLORS.peachBorder,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.clayBottomRim,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  accent: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.dustyRose,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  outline: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  danger: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.dangerRose,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.xs,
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
  fab: {
    minHeight: 50,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.softCharcoal,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 245, 245, 0.16)',
    ...SHADOWS.lg,
  },
};

export const INPUT_STYLES: Record<
  'box' | 'boxFocused' | 'boxError' | 'text',
  ViewStyle | TextStyle
> = {
  box: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  boxFocused: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.softCharcoal,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...SHADOWS.xs,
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
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 10,
  },
};

export const MODAL_STYLES: Record<'backdrop' | 'card' | 'sheet', ViewStyle> = {
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 74, 74, 0.36)',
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
    borderWidth: 1,
    borderColor: COLORS.hairline,
    ...SHADOWS.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: COLORS.blushWhite,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    padding: 20,
    borderTopWidth: 1,
    borderColor: COLORS.hairline,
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
    border: '#E5BFC6',
    text: '#4A4A4A',
  },
  navSelected: {
    icon: '#4A4A4A',
    bg: '#F7D6D0',
    border: '#E2B4BD',
    text: '#4A4A4A',
  },
  navIdle: {
    icon: '#766B6D',
    bg: 'transparent',
    border: 'transparent',
    text: '#645A5C',
  },
  lavender: {
    icon: '#4A4A4A',
    bg: '#FDF0EE',
    border: '#EED8DC',
    text: '#4A4A4A',
  },
  sage: {
    icon: '#4A4A4A',
    bg: '#F7D6D0',
    border: '#E5BFC6',
    text: '#4A4A4A',
  },
  terracotta: {
    icon: '#8B4D59',
    bg: '#FBEAED',
    border: '#E2B4BD',
    text: '#8B4D59',
  },
  blocked: {
    icon: '#9E404E',
    bg: '#FBEAED',
    border: '#E2B4BD',
    text: '#9E404E',
  },
  charcoal: {
    icon: '#4A4A4A',
    bg: '#FDF0EE',
    border: '#EED8DC',
    text: '#4A4A4A',
  },
  onDark: {
    icon: '#FFF5F5',
    bg: 'rgba(255, 245, 245, 0.16)',
    border: 'rgba(255, 245, 245, 0.28)',
    text: '#FFF5F5',
  },
  onDarkAccent: {
    icon: '#F7D6D0',
    bg: 'rgba(247, 214, 208, 0.2)',
    border: 'rgba(247, 214, 208, 0.32)',
    text: '#FFF5F5',
  },
  disabled: {
    icon: '#766B6D',
    bg: '#FDF0EE',
    border: '#EED8DC',
    text: '#766B6D',
  },
};
