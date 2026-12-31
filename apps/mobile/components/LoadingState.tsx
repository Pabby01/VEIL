import { veilSpacing, veilTypography } from "@veil/ui";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useVeilTheme } from "../providers/themeStore";

export function LoadingState({
  message = "Initializing shielded environment...",
}: {
  message?: string;
}) {
  const theme = useVeilTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      <ActivityIndicator size="large" color={theme.primary} />
      <Text style={[styles.text, { color: theme.onSurfaceVariant }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: veilSpacing.md,
    padding: veilSpacing.xl,
  },
  text: {
    ...veilTypography.body,
    textAlign: "center",
  },
});
