/**
 * VEIL Unified Dual-Theme Design System
 * Combines Obsidian Vault (dark mode) and Kinetic Daylight (light mode)
 * anchored in AnomaPay brand colors and Outfit + DM Sans + JetBrains Mono typography.
 */
export const veilBrand = {
  name: "VEIL",
  tagline: "Share expenses without sharing your life.",
  subTagline: "Private money. Shared experiences.",
} as const;

export const veilPalette = {
  anomaCrimson: "#F51C2B",
  anomaLime: "#C4FC50",
  anomaObsidian: "#131313",
  anomaStone: "#F5ECEC",
  anomaGrey: "#999999",
  anomaWhite: "#FFFFFF",
} as const;

export interface VeilThemeColors {
  mode: "dark" | "light";
  surface: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  heroCard: string;
  onHeroCard: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  error: string;
  onError: string;
  warning: string;
  warningContainer: string;
}

export const veilThemes: Record<"dark" | "light", VeilThemeColors> = {
  dark: {
    mode: "dark",
    surface: "#131313",
    surfaceContainerLow: "#1C1B1B",
    surfaceContainer: "#252323",
    surfaceContainerHigh: "#313030",
    onSurface: "#FFFFFF",
    onSurfaceVariant: "#ADABAA",
    outline: "#787776",
    outlineVariant: "#2E2B2B",
    primary: "#C0001A",
    onPrimary: "#FFFFFF",
    primaryContainer: "#2E1416",
    onPrimaryContainer: "#FFB3AD",
    heroCard: "#F5ECEC",
    onHeroCard: "#131313",
    secondary: "#C4FC50",
    onSecondary: "#141F00",
    secondaryContainer: "#1F2913",
    onSecondaryContainer: "#C4FC50",
    error: "#FFB4AB",
    onError: "#690005",
    warning: "#F59E0B",
    warningContainer: "rgba(245, 158, 11, 0.16)",
  },
  light: {
    mode: "light",
    surface: "#F5ECEC",
    surfaceContainerLow: "#FAF5F5",
    surfaceContainer: "#FFFFFF",
    surfaceContainerHigh: "#EAE0E0",
    onSurface: "#131313",
    onSurfaceVariant: "#5F5E5E",
    outline: "#929090",
    outlineVariant: "#E4D8D8",
    primary: "#C0001A",
    onPrimary: "#FFFFFF",
    primaryContainer: "#FFDAD6",
    onPrimaryContainer: "#410003",
    heroCard: "#131313",
    onHeroCard: "#FFFFFF",
    secondary: "#4A6700",
    onSecondary: "#FFFFFF",
    secondaryContainer: "#C4FC50",
    onSecondaryContainer: "#141F00",
    error: "#BA1A1A",
    onError: "#FFFFFF",
    warning: "#B45309",
    warningContainer: "rgba(180, 83, 9, 0.12)",
  },
};

export type VeilThemeMode = keyof typeof veilThemes;

// Legacy convenience alias mapped to Obsidian Vault (dark)
export const veilColors = {
  background: veilThemes.dark.surface,
  surface: veilThemes.dark.surfaceContainerLow,
  surfaceElevated: veilThemes.dark.surfaceContainer,
  surfaceHover: veilThemes.dark.surfaceContainerHigh,
  border: veilThemes.dark.outlineVariant,
  borderSubtle: veilThemes.dark.outlineVariant,
  textPrimary: veilThemes.dark.onSurface,
  textSecondary: veilThemes.dark.onSurfaceVariant,
  textMuted: veilThemes.dark.outline,
  textInverse: veilThemes.dark.onHeroCard,
  accent: veilThemes.dark.primary,
  accentMuted: veilThemes.dark.primaryContainer,
  accentHover: veilPalette.anomaCrimson,
  success: veilThemes.dark.secondary,
  successMuted: veilThemes.dark.secondaryContainer,
  warning: veilThemes.dark.warning,
  warningMuted: veilThemes.dark.warningContainer,
  danger: veilThemes.dark.error,
  dangerMuted: veilThemes.dark.primaryContainer,
} as const;

export const veilSpacing = {
  gutterXs: 4,
  gutterSm: 8,
  gutterMd: 12,
  gutterLg: 16,
  gutterXl: 20,
  gutter2xl: 24,
  section: 32,
  pageMargin: 20,
  // Numeric aliases
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const veilRadii = {
  sm: 6,
  default: 12,
  md: 16,
  lg: 20,
  xl: 24,
  full: 9999,
  pill: 9999,
} as const;

export const veilMotion = {
  stateChangeMs: 120,
  surfaceEnterMs: 240,
  surfaceExitMs: 160,
  progressFillMs: 380,
} as const;

export const veilTypography = {
  displayLg: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: "700" as const,
    letterSpacing: -0.75,
  },
  displayLgMobile: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: "700" as const,
    letterSpacing: -0.5,
  },
  headlineLg: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "700" as const,
    letterSpacing: -0.5,
  },
  headlineLgMobile: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700" as const,
    letterSpacing: -0.35,
  },
  headlineMd: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "600" as const,
    letterSpacing: -0.2,
  },
  titleLg: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600" as const,
    letterSpacing: -0.1,
  },
  titleMd: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600" as const,
    letterSpacing: 0,
  },
  bodyLg: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "400" as const,
    letterSpacing: 0,
  },
  bodyMd: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400" as const,
    letterSpacing: 0,
  },
  bodySm: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "400" as const,
    letterSpacing: 0.1,
  },
  labelLg: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "600" as const,
    letterSpacing: 0.1,
  },
  labelMd: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600" as const,
    letterSpacing: 0.2,
  },
  labelSm: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: "600" as const,
    letterSpacing: 0.3,
  },
  monoSm: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500" as const,
    letterSpacing: 0.2,
  },
  // Legacy aliases
  display: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: "700" as const,
    letterSpacing: -0.5,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "600" as const,
    letterSpacing: -0.2,
  },
  headline: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600" as const,
    letterSpacing: 0,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400" as const,
    letterSpacing: 0,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500" as const,
    letterSpacing: 0.2,
  },
  micro: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: "600" as const,
    letterSpacing: 0.3,
  },
  numeric: {
    fontVariant: ["tabular-nums"] as ("tabular-nums")[],
  },
} as const;
