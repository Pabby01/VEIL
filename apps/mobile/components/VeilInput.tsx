import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useVeilTheme } from "../providers/themeStore";

export interface VeilInputProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string;
  prefix?: string;
}

export function VeilInput({ label, hint, error, prefix, style, ...props }: VeilInputProps) {
  const theme = useVeilTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.onSurfaceVariant }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: theme.surfaceContainerLow,
            borderColor: error ? theme.error : theme.outlineVariant,
          },
        ]}
      >
        {prefix ? (
          <Text style={[styles.prefix, { color: theme.onSurfaceVariant }]}>{prefix}</Text>
        ) : null}
        <TextInput
          placeholderTextColor={theme.outline}
          style={[styles.input, { color: theme.onSurface }, style]}
          {...props}
        />
      </View>
      {error ? (
        <Text style={[styles.helper, { color: theme.error }]}>{error}</Text>
      ) : hint ? (
        <Text style={[styles.helper, { color: theme.outline }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: veilSpacing.gutterXs + 2,
  },
  label: {
    ...veilTypography.labelMd,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 50,
    borderRadius: veilRadii.default,
    borderWidth: 1,
    paddingHorizontal: veilSpacing.gutterLg,
    gap: veilSpacing.gutterSm,
  },
  prefix: {
    ...veilTypography.titleMd,
  },
  input: {
    flex: 1,
    ...veilTypography.bodyLg,
    paddingVertical: veilSpacing.gutterMd,
  },
  helper: {
    ...veilTypography.bodySm,
  },
});
