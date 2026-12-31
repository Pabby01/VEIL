import { veilSpacing } from "@veil/ui";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useVeilTheme } from "../providers/themeStore";

export function ScreenContainer({
  children,
  scrollable = true,
  bottomPadding = 0,
  style,
}: {
  children: ReactNode;
  scrollable?: boolean;
  bottomPadding?: number;
  style?: ViewStyle;
}) {
  const theme = useVeilTheme();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.surface }, style]}
      edges={["top"]}
    >
      {scrollable ? (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            bottomPadding > 0 ? { paddingBottom: veilSpacing.lg + bottomPadding } : null,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.staticContent,
            bottomPadding > 0 ? { paddingBottom: veilSpacing.lg + bottomPadding } : null,
          ]}
        >
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: veilSpacing.lg,
    paddingVertical: veilSpacing.lg,
    gap: veilSpacing.lg,
  },
  staticContent: {
    flex: 1,
    paddingHorizontal: veilSpacing.lg,
    paddingVertical: veilSpacing.lg,
    gap: veilSpacing.lg,
  },
});
