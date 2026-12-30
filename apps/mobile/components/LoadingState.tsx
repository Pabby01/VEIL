import { veilColors, veilSpacing, veilTypography } from "@veil/ui";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

export function LoadingState({ message = "Initializing shielded environment..." }: { message?: string }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={veilColors.accent} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: veilColors.background,
    alignItems: "center",
    justifyContent: "center",
    gap: veilSpacing.md,
    padding: veilSpacing.xl,
  },
  text: {
    ...veilTypography.body,
    color: veilColors.textSecondary,
    textAlign: "center",
  },
});
