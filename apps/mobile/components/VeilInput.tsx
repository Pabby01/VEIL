import { veilColors, veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

export interface VeilInputProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string;
}

export function VeilInput({ label, hint, error, style, ...props }: VeilInputProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={veilColors.textMuted}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...props}
      />
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hintText}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: veilSpacing.xs,
  },
  label: {
    ...veilTypography.caption,
    color: veilColors.textSecondary,
  },
  input: {
    height: 50,
    borderRadius: veilRadii.md,
    borderWidth: 1,
    borderColor: veilColors.border,
    backgroundColor: veilColors.surface,
    paddingHorizontal: veilSpacing.md,
    color: veilColors.textPrimary,
    ...veilTypography.body,
  },
  inputError: {
    borderColor: veilColors.danger,
  },
  hintText: {
    ...veilTypography.caption,
    color: veilColors.textMuted,
  },
  errorText: {
    ...veilTypography.caption,
    color: veilColors.danger,
  },
});
