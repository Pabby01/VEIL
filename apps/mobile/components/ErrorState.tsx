import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { StyleSheet, Text, View } from "react-native";
import { useVeilTheme } from "../providers/themeStore";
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
  const theme = useVeilTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.primaryContainer,
          borderColor: theme.error,
        },
      ]}
    >
      <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
      <Text style={[styles.message, { color: theme.onSurfaceVariant }]}>{message}</Text>
      {onRetry ? <VeilButton label="Try again" variant="secondary" size="sm" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: veilRadii.lg,
    padding: veilSpacing.lg,
    gap: veilSpacing.sm,
  },
  title: {
    ...veilTypography.headline,
  },
  message: {
    ...veilTypography.body,
  },
});
