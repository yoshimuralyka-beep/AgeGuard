import { Platform, TextStyle, ViewStyle } from 'react-native';

export const COLORS = {
  // Warm Orchid Core Brand & Surfaces
  primary: '#382A45', // Deep Plum
  primaryDark: '#281D33',
  primarySoft: '#EFEBF5',
  primaryFixed: '#E4DCF0',

  lavender: '#B8A6D9', // Soft Lavender
  lavenderSoft: '#F1ECF8',
  lavenderBorder: '#D5C8EB',
  lavenderDeep: '#5E4B80',

  terracotta: '#D9826B', // Terracotta
  terracottaSoft: '#FBF1EE',
  terracottaBorder: '#ECC5BA',
  terracottaDeep: '#964732',
  terracottaSolid: '#B85A42',

  sage: '#A8B99A', // Muted Sage
  sageSoft: '#F0F4EC',
  sageBorder: '#CFD9C5',
  sageDeep: '#485E3B',
  sageSolid: '#4E6640',

  secondary: '#B8A6D9',
  secondaryDeep: '#5E4B80',

  background: '#F8F5F0', // Warm Ivory
  surface: '#FFFFFF',
  surfaceSubtle: '#F2EDE6',
  surfaceBright: '#F8F5F0',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F2EDE6',
  surfaceContainer: '#E9E2D8',
  surfaceContainerHigh: '#DFD7CB',
  surfaceContainerHighest: '#D4CABE',
  surfaceVariant: '#E9E2D8',
  surfaceDim: '#DFD7CB',

  primaryContainer: '#382A45',
  headerBg: '#382A45',
  inverseSurface: '#281D33',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#E5DCF2',

  onSecondary: '#382A45',
  secondaryContainer: '#F0F4EC',
  onSecondaryContainer: '#485E3B',
  secondaryFixed: '#EFEBF5',

  onTertiaryContainer: '#485E3B',
  tertiaryFixed: '#F0F4EC',
  tertiaryFixedDim: '#A8B99A',
  onTertiaryFixed: '#2D3E25',

  // Charcoal Typography & Warm Borders
  textPrimary: '#302D33',
  textSecondary: '#5F5965',
  textMuted: '#787180',
  onBackground: '#302D33',
  onSurface: '#302D33',
  onSurfaceVariant: '#5F5965',
  outline: '#787180',
  outlineVariant: '#E4DDD2',
  border: '#E4DDD2',

  // Semantic Accents
  success: '#485E3B',
  successSolid: '#4E6640',
  successBg: '#F0F4EC',
  successBorder: '#CFD9C5',

  warning: '#D9826B',
  warningDeep: '#964732',
  warningBg: '#FBF1EE',
  warningBorder: '#ECC5BA',

  error: '#C4514B',
  errorDeep: '#8C302B',
  errorBg: '#FCEEED',
  errorBorder: '#EBC2C0',
  onError: '#F8F5F0',
  errorContainer: '#FCEEED',
  onErrorContainer: '#8C302B',

  // Compatibility Aliases harmonized into Warm Orchid
  emerald50: '#F0F4EC',
  emerald100: '#E2EBD9',
  emerald200: '#CFD9C5',
  emerald400: '#A8B99A',
  emerald700: '#4E6640',
  emerald800: '#485E3B',
  emerald900: '#35472B',
  emerald950: '#24301D',

  amber50: '#FBF1EE',
  amber100: '#F6E1DB',
  amber200: '#ECC5BA',
  amber400: '#D9826B',
  amber600: '#D9826B',
  amber700: '#B85A42',
  amber800: '#964732',
  amber900: '#723322',
  amber950: '#4F2115',

  red50: '#FCEEED',
  red100: '#F7D9D7',
  red200: '#EBC2C0',
  red300: '#DD9C98',
  red500: '#C4514B',
  red600: '#B0433E',
  red700: '#8C302B',
  red800: '#762622',
  red900: '#5D1D1A',
  red950: '#411210',

  teal50: '#F0F4EC',
  teal100: '#E2EBD9',
  teal200: '#CFD9C5',
  teal300: '#B8C8AB',
  teal400: '#A8B99A',
  teal500: '#7E966F',
  teal700: '#485E3B',
  teal800: '#3B4E30',
  teal900: '#2B3A23',

  indigo50: '#EFEBF5',
  indigo700: '#382A45',
  blue50: '#F2EDE6',
  blue700: '#382A45',
  blue800: '#281D33',
  purple50: '#F1ECF8',
  purple700: '#5E4B80',

  slate50: '#F8F5F0',
  slate100: '#F2EDE6',
  slate200: '#E4DDD2',
  slate300: '#D4CABE',
  slate400: '#9C94A4',
  slate500: '#787180',
  slate700: '#5F5965',
  slate900: '#302D33',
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

export const MOTION = {
  fast: 160,
  normal: 220,
  slow: 280,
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
    color: '#F8F5F0',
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
      shadowColor: '#382A45',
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
      shadowColor: '#382A45',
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
      shadowColor: '#382A45',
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
      shadowColor: '#382A45',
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
      shadowColor: '#382A45',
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
    backgroundColor: COLORS.lavenderSoft,
    borderWidth: 1,
    borderColor: COLORS.lavenderBorder,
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

export const INPUT_STYLES: Record<'box' | 'boxFocused' | 'boxError' | 'text', ViewStyle | TextStyle> = {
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
  boxFocused: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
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
    backgroundColor: 'rgba(56, 42, 69, 0.56)',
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

export type WarmOrchidIconTone =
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
  WarmOrchidIconTone,
  { icon: string; bg: string; border: string; text: string }
> = {
  primary: {
    icon: '#382A45',
    bg: '#EFEBF5',
    border: '#D5C8EB',
    text: '#382A45',
  },
  navSelected: {
    icon: '#382A45',
    bg: '#F1ECF8',
    border: '#D5C8EB',
    text: '#382A45',
  },
  navIdle: {
    icon: '#5F5965',
    bg: 'transparent',
    border: 'transparent',
    text: '#5F5965',
  },
  lavender: {
    icon: '#5E4B80',
    bg: '#F1ECF8',
    border: '#D5C8EB',
    text: '#5E4B80',
  },
  sage: {
    icon: '#485E3B',
    bg: '#F0F4EC',
    border: '#CFD9C5',
    text: '#485E3B',
  },
  terracotta: {
    icon: '#964732',
    bg: '#FBF1EE',
    border: '#ECC5BA',
    text: '#964732',
  },
  blocked: {
    icon: '#8C302B',
    bg: '#FCEEED',
    border: '#EBC2C0',
    text: '#8C302B',
  },
  charcoal: {
    icon: '#302D33',
    bg: '#F2EDE6',
    border: '#E4DDD2',
    text: '#302D33',
  },
  onDark: {
    icon: '#F8F5F0',
    bg: 'rgba(184, 166, 217, 0.18)',
    border: 'rgba(184, 166, 217, 0.35)',
    text: '#F8F5F0',
  },
  onDarkAccent: {
    icon: '#B8A6D9',
    bg: 'rgba(184, 166, 217, 0.22)',
    border: 'rgba(184, 166, 217, 0.4)',
    text: '#E5DCF2',
  },
  disabled: {
    icon: '#9C94A4',
    bg: '#E9E2D8',
    border: '#E4DDD2',
    text: '#787180',
  },
};

