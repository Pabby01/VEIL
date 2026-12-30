/**
 * VEIL Design Tokens — Minimal, Private, High-Trust Fintech Aesthetic.
 * Shared across React Native (mobile) and Next.js (web).
 */
export const veilBrand = {
  name: "VEIL",
  tagline: "Private money. Shared experiences.",
} as const;

export const veilColors = {
  // Surfaces (dark-first obsidian palette)
  background: "#090B0E",
  surface: "#11151B",
  surfaceElevated: "#171C24",
  surfaceHover: "#1D242E",
  border: "#232A35",
  borderSubtle: "#1A2029",

  // Text hierarchy
  textPrimary: "#F4F6F9",
  textSecondary: "#9AA4B2",
  textMuted: "#687385",
  textInverse: "#090B0E",

  // Brand & Privacy accents
  accent: "#2DD4BF", // Muted privacy teal
  accentMuted: "rgba(45, 212, 191, 0.14)",
  accentHover: "#14B8A6",

  // Semantic statuses
  success: "#22C55E",
  successMuted: "rgba(34, 197, 94, 0.14)",
  warning: "#F59E0B",
  warningMuted: "rgba(245, 158, 11, 0.14)",
  danger: "#EF4444",
  dangerMuted: "rgba(239, 68, 68, 0.14)",
} as const;

export const veilSpacing = {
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
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 9999,
} as const;

export const veilTypography = {
  display: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "700" as const,
    letterSpacing: -0.8,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "600" as const,
    letterSpacing: -0.4,
  },
  headline: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "600" as const,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "400" as const,
    letterSpacing: 0,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500" as const,
    letterSpacing: 0.1,
  },
  micro: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "600" as const,
    letterSpacing: 0.6,
  },
  numeric: {
    fontVariant: ["tabular-nums"] as ("tabular-nums")[],
  },
} as const;
