import { veilColors, veilSpacing } from "@veil/ui";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function ScreenContainer({
  children,
  scrollable = true,
}: {
  children: ReactNode;
  scrollable?: boolean;
}) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      {scrollable ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.staticContent}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: veilColors.background,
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
