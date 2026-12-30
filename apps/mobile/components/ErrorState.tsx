import { veilColors, veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { StyleSheet, Text, View } from "react-native";
import { VeilButton } from "./VeilButton";

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? <VeilButton label="Try again" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: veilColors.dangerMuted,
    borderColor: veilColors.danger,
    borderWidth: 1,
    borderRadius: veilRadii.lg,
    padding: veilSpacing.lg,
    gap: veilSpacing.sm,
  },
  title: {
    ...veilTypography.headline,
    color: veilColors.textPrimary,
  },
  message: {
    ...veilTypography.body,
    color: veilColors.textSecondary,
  },
});
