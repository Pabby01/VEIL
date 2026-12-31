import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { StyleSheet, Text, View } from "react-native";
import { useVeilTheme } from "../providers/themeStore";

export type VeilBadgeTone = "shielded" | "warning" | "danger" | "neutral";

export function VeilBadge({
  label,
  tone = "neutral",
  dot = false,
}: {
  label: string;
  tone?: VeilBadgeTone;
  dot?: boolean;
}) {
  const theme = useVeilTheme();

  const bg =
    tone === "shielded"
      ? theme.secondaryContainer
      : tone === "warning"
        ? theme.warningContainer
        : tone === "danger"
          ? theme.primaryContainer
          : theme.surfaceContainer;

  const fg =
    tone === "shielded"
      ? theme.onSecondaryContainer
      : tone === "warning"
        ? theme.warning
        : tone === "danger"
          ? theme.onPrimaryContainer
          : theme.onSurfaceVariant;

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: fg }]} /> : null}
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: veilSpacing.gutterXs + 2,
    paddingHorizontal: veilSpacing.gutterMd,
    paddingVertical: veilSpacing.gutterXs + 1,
    borderRadius: veilRadii.full,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: veilRadii.full,
  },
  label: {
    ...veilTypography.labelSm,
  },
});
