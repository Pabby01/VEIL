import { veilRadii, veilTypography } from "@veil/ui";
import { StyleSheet, Text, View } from "react-native";
import { useVeilTheme } from "../providers/themeStore";

export function VeilAvatar({
  name,
  size = 40,
  shieldedDot = false,
  accentLime = false,
}: {
  name: string;
  size?: number;
  shieldedDot?: boolean;
  accentLime?: boolean;
}) {
  const theme = useVeilTheme();
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "V";

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: accentLime ? theme.secondary : theme.surfaceContainerHigh,
          borderColor: theme.outlineVariant,
          borderWidth: accentLime ? 0 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.initials,
          {
            color: accentLime ? theme.onSecondary : theme.onSurface,
            fontSize: Math.round(size * 0.36),
          },
        ]}
      >
        {initials}
      </Text>
      {shieldedDot ? (
        <View
          style={[
            styles.dot,
            { backgroundColor: theme.secondary, borderColor: theme.surface },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    ...veilTypography.labelMd,
    fontWeight: "700",
  },
  dot: {
    position: "absolute",
    right: -1,
    bottom: -1,
    width: 10,
    height: 10,
    borderRadius: veilRadii.full,
    borderWidth: 2,
  },
});
