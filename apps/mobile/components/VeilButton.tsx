import { veilColors, veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from "react-native";

export interface VeilButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost";
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function VeilButton({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  style,
}: VeilButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === "primary" && styles.primary,
        variant === "secondary" && styles.secondary,
        variant === "ghost" && styles.ghost,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === "primary" ? veilColors.textInverse : veilColors.accent}
        />
      ) : (
        <Text
          style={[
            styles.label,
            variant === "primary" && styles.labelPrimary,
            variant === "secondary" && styles.labelSecondary,
            variant === "ghost" && styles.labelGhost,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: veilRadii.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: veilSpacing.lg,
  },
  primary: {
    backgroundColor: veilColors.accent,
  },
  secondary: {
    backgroundColor: veilColors.surfaceElevated,
    borderWidth: 1,
    borderColor: veilColors.border,
  },
  ghost: {
    backgroundColor: "transparent",
  },
  pressed: {
    opacity: 0.86,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    ...veilTypography.headline,
  },
  labelPrimary: {
    color: veilColors.textInverse,
  },
  labelSecondary: {
    color: veilColors.textPrimary,
  },
  labelGhost: {
    color: veilColors.accent,
  },
});
