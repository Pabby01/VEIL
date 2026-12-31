import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useVeilTheme } from "../providers/themeStore";

export function VeilModal({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const theme = useVeilTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surfaceContainerLow,
              borderColor: theme.outlineVariant,
            },
          ]}
        >
          <View style={styles.handleRow}>
            <View style={[styles.handle, { backgroundColor: theme.outlineVariant }]} />
          </View>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={[styles.close, { color: theme.onSurfaceVariant }]}>Close</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "86%",
    borderTopLeftRadius: veilRadii.xl,
    borderTopRightRadius: veilRadii.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: veilSpacing.pageMargin,
    paddingBottom: veilSpacing.xxl,
  },
  handleRow: {
    alignItems: "center",
    paddingVertical: veilSpacing.gutterMd,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: veilRadii.full,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: veilSpacing.gutterLg,
  },
  title: {
    ...veilTypography.titleLg,
  },
  close: {
    ...veilTypography.labelLg,
  },
  content: {
    gap: veilSpacing.gutterLg,
    paddingBottom: veilSpacing.gutterXl,
  },
});
