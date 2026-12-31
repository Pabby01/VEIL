import { veilBrand, veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemePreferencesStore, useVeilTheme } from "../providers/themeStore";
import { VeilAvatar } from "./VeilAvatar";
import { VeilBadge } from "./VeilBadge";
import { ThemeIcon } from "./VeilIcons";

export interface VeilHeaderProps {
  title?: string;
  subtitle?: string;
  displayName?: string;
  showShieldStatus?: boolean;
  rightActionLabel?: string;
  onRightAction?: () => void;
  showBack?: boolean;
}

export function VeilHeader({
  title,
  subtitle,
  displayName = "VEIL Member",
  showShieldStatus = true,
  rightActionLabel,
  onRightAction,
  showBack = false,
}: VeilHeaderProps) {
  const router = useRouter();
  const theme = useVeilTheme();
  const mode = useThemePreferencesStore((s) => s.themeMode);
  const toggleThemeMode = useThemePreferencesStore((s) => s.toggleThemeMode);

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backBtn,
              {
                backgroundColor: theme.surfaceContainerLow,
                borderColor: theme.outlineVariant,
              },
              pressed && { opacity: 0.75 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={[styles.backText, { color: theme.onSurface }]}>‹</Text>
          </Pressable>
        ) : null}

        <View style={styles.titleBlock}>
          {title ? (
            <>
              <Text style={[styles.title, { color: theme.onSurface }]} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </>
          ) : (
            <View style={styles.brandRow}>
              <Text style={[styles.wordmark, { color: theme.onSurface }]}>{veilBrand.name}</Text>
              {showShieldStatus ? <VeilBadge label="Shielded" tone="shielded" dot /> : null}
            </View>
          )}
        </View>
      </View>

      <View style={styles.right}>
        {rightActionLabel && onRightAction ? (
          <Pressable
            onPress={onRightAction}
            style={({ pressed }) => [
              styles.actionChip,
              {
                backgroundColor: theme.surfaceContainerLow,
                borderColor: theme.outlineVariant,
              },
              pressed && { opacity: 0.75 },
            ]}
            accessibilityRole="button"
          >
            <Text style={[styles.actionLabel, { color: theme.onSurface }]}>
              {rightActionLabel}
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={toggleThemeMode}
          accessibilityRole="button"
          accessibilityLabel={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          style={({ pressed }) => [
            styles.iconCircle,
            {
              backgroundColor: theme.surfaceContainerLow,
              borderColor: theme.outlineVariant,
            },
            pressed && { opacity: 0.75 },
          ]}
        >
          <ThemeIcon mode={mode} color={theme.onSurfaceVariant} size={15} />
        </Pressable>

        <Pressable
          onPress={() => router.push("/settings")}
          accessibilityRole="button"
          accessibilityLabel="Open profile and security settings"
          style={({ pressed }) => [pressed && { opacity: 0.8 }]}
        >
          <VeilAvatar name={displayName} size={38} shieldedDot />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: veilSpacing.md,
  },
  left: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: veilSpacing.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: veilRadii.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: "600",
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: veilSpacing.sm,
  },
  wordmark: {
    ...veilTypography.titleLg,
    letterSpacing: 1.5,
  },
  title: {
    ...veilTypography.titleLg,
  },
  subtitle: {
    ...veilTypography.caption,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: veilSpacing.sm,
  },
  actionChip: {
    paddingHorizontal: veilSpacing.md,
    paddingVertical: veilSpacing.xs,
    borderRadius: veilRadii.pill,
    borderWidth: 1,
  },
  actionLabel: {
    ...veilTypography.caption,
    fontWeight: "600",
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: veilRadii.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
