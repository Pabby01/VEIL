import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { usePathname, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVeilTheme } from "../providers/themeStore";

interface DockTab {
  key: "index" | "groups" | "requests" | "activity";
  label: string;
  glyph: string;
  href: "/(tabs)" | "/(tabs)/groups" | "/(tabs)/requests" | "/(tabs)/activity";
}

const LEFT_TABS: DockTab[] = [
  { key: "index", label: "Home", glyph: "⌂", href: "/(tabs)" },
  { key: "groups", label: "Groups", glyph: "◎", href: "/(tabs)/groups" },
];

const RIGHT_TABS: DockTab[] = [
  { key: "requests", label: "Requests", glyph: "⇄", href: "/(tabs)/requests" },
  { key: "activity", label: "Activity", glyph: "≡", href: "/(tabs)/activity" },
];

export const FLOATING_DOCK_HEIGHT = 104;

export function FloatingDock() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useVeilTheme();

  const isActive = (tab: DockTab): boolean => {
    if (tab.key === "index") {
      return pathname === "/" || pathname === "/(tabs)" || pathname === "/index";
    }
    return pathname.endsWith(`/${tab.key}`);
  };

  const renderTab = (tab: DockTab) => {
    const active = isActive(tab);
    return (
      <Pressable
        key={tab.key}
        onPress={() => router.replace(tab.href)}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={tab.label}
        style={({ pressed }) => [styles.tabItem, pressed && { opacity: 0.72 }]}
      >
        <Text
          style={[
            styles.glyph,
            { color: active ? theme.primary : theme.outline },
          ]}
        >
          {tab.glyph}
        </Text>
        <Text
          style={[
            styles.label,
            {
              color: active ? theme.onSurface : theme.outline,
              fontWeight: active ? "600" : "500",
            },
          ]}
        >
          {tab.label}
        </Text>
        {active ? (
          <View style={[styles.activeDot, { backgroundColor: theme.primary }]} />
        ) : (
          <View style={styles.activeDotPlaceholder} />
        )}
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          bottom: Math.max(insets.bottom, veilSpacing.sm) + veilSpacing.xs,
        },
      ]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: theme.surfaceContainer,
            borderColor: theme.outlineVariant,
          },
        ]}
      >
        <View style={styles.sideGroup}>{LEFT_TABS.map(renderTab)}</View>

        <Pressable
          onPress={() => router.push("/pay")}
          accessibilityRole="button"
          accessibilityLabel="Quick shielded payment"
          style={({ pressed }) => [
            styles.centerOrb,
            {
              backgroundColor: theme.primary,
              borderColor: theme.surface,
            },
            pressed && { transform: [{ scale: 0.94 }] },
          ]}
        >
          <Text style={[styles.centerOrbText, { color: theme.onPrimary }]}>↗</Text>
        </Pressable>

        <View style={styles.sideGroup}>{RIGHT_TABS.map(renderTab)}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: veilSpacing.lg,
    right: veilSpacing.lg,
    alignItems: "center",
  },
  pill: {
    width: "100%",
    maxWidth: 440,
    minHeight: 68,
    borderRadius: veilRadii.pill,
    borderWidth: 1,
    paddingHorizontal: veilSpacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 8,
  },
  sideGroup: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: veilSpacing.xs,
    paddingHorizontal: veilSpacing.sm,
    gap: 2,
    minWidth: 58,
  },
  glyph: {
    fontSize: 17,
    lineHeight: 20,
  },
  label: {
    ...veilTypography.micro,
    fontSize: 11,
  },
  activeDot: {
    width: 14,
    height: 3,
    borderRadius: veilRadii.pill,
    marginTop: 1,
  },
  activeDotPlaceholder: {
    width: 14,
    height: 3,
    marginTop: 1,
  },
  centerOrb: {
    width: 54,
    height: 54,
    borderRadius: veilRadii.pill,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -22,
    shadowColor: "#8E1126",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  centerOrbText: {
    fontSize: 22,
    fontWeight: "700",
    lineHeight: 24,
  },
});
