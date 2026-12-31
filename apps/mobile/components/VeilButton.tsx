import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from "react-native";
import { useVeilTheme } from "../providers/themeStore";

export interface VeilButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "heroInverse";
  size?: "md" | "sm";
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function VeilButton({
  label,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  style,
}: VeilButtonProps) {
  const theme = useVeilTheme();
  const isDisabled = disabled || loading;

  const backgroundColor =
    variant === "primary"
      ? theme.primary
      : variant === "secondary"
        ? theme.surfaceContainer
        : variant === "heroInverse"
          ? theme.heroCard
          : "transparent";

  const borderColor =
    variant === "secondary" ? theme.outlineVariant : "transparent";

  const textColor =
    variant === "primary"
      ? theme.onPrimary
      : variant === "heroInverse"
        ? theme.onHeroCard
        : variant === "ghost"
          ? theme.primary
          : theme.onSurface;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === "sm" ? styles.sm : styles.md,
        {
          backgroundColor,
          borderColor,
          borderWidth: variant === "secondary" ? 1 : 0,
        },
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <Text style={[size === "sm" ? styles.labelSm : styles.labelMd, { color: textColor }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: veilRadii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  md: {
    minHeight: 50,
    paddingHorizontal: veilSpacing.gutterXl,
  },
  sm: {
    minHeight: 38,
    paddingHorizontal: veilSpacing.gutterLg,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.45,
  },
  labelMd: {
    ...veilTypography.labelLg,
  },
  labelSm: {
    ...veilTypography.labelMd,
  },
});
