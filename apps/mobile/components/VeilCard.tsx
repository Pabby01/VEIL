import { veilRadii, veilSpacing } from "@veil/ui";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { useVeilTheme } from "../providers/themeStore";

export interface VeilCardProps {
  children: ReactNode;
  variant?: "elevated" | "hero" | "outlined";
  onPress?: () => void;
  style?: ViewStyle;
}

export function VeilCard({
  children,
  variant = "elevated",
  onPress,
  style,
}: VeilCardProps) {
  const theme = useVeilTheme();

  const cardStyle: ViewStyle = {
    backgroundColor:
      variant === "hero" ? theme.heroCard : theme.surfaceContainerLow,
    borderColor:
      variant === "hero" ? "transparent" : theme.outlineVariant,
    borderWidth: variant === "hero" ? 0 : 1,
    borderRadius: variant === "hero" ? veilRadii.xl : veilRadii.lg,
    padding: variant === "hero" ? veilSpacing.gutter2xl : veilSpacing.gutterXl,
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.base, cardStyle, pressed && styles.pressed, style]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[styles.base, cardStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    gap: veilSpacing.gutterMd,
  },
  pressed: {
    opacity: 0.9,
  },
});
