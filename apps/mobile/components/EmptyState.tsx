import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { StyleSheet, Text, View } from "react-native";
import { useVeilTheme } from "../providers/themeStore";
import { VeilButton } from "./VeilButton";

export interface EmptyStateProps {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  const theme = useVeilTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surfaceContainerLow,
          borderColor: theme.outlineVariant,
        },
      ]}
    >
      <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
      <Text style={[styles.message, { color: theme.onSurfaceVariant }]}>{message}</Text>
      {actionLabel && onAction ? (
        <View style={styles.actionRow}>
          <VeilButton label={actionLabel} variant="secondary" size="sm" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: veilRadii.lg,
    padding: veilSpacing.lg,
    gap: veilSpacing.xs,
    alignItems: "flex-start",
  },
  title: {
    ...veilTypography.headline,
  },
  message: {
    ...veilTypography.body,
  },
  actionRow: {
    marginTop: veilSpacing.sm,
  },
});
