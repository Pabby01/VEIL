import { useQuery } from "@tanstack/react-query";
import { formatMaskedAmount } from "@veil/shared";
import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { EmptyState } from "../../components/EmptyState";
import { FLOATING_DOCK_HEIGHT } from "../../components/FloatingDock";
import { HonestyBanner } from "../../components/HonestyBanner";
import { ScreenContainer } from "../../components/ScreenContainer";
import { VeilBadge } from "../../components/VeilBadge";
import { VeilButton } from "../../components/VeilButton";
import { VeilCard } from "../../components/VeilCard";
import { VeilHeader } from "../../components/VeilHeader";
import { useVeilTheme } from "../../providers/themeStore";
import { useVeilServices } from "../../providers/veilServices";
import { useWalletStore } from "../../providers/walletStore";

export default function HomeDashboardScreen() {
  const router = useRouter();
  const theme = useVeilTheme();
  const { dataStore, paymentGateway } = useVeilServices();
  const { hideBalances, toggleHideBalances, payAddress } = useWalletStore();

  const sessionQuery = useQuery({
    queryKey: ["session"],
    queryFn: () => dataStore.auth.getSession(),
  });

  const userId = sessionQuery.data?.userId ?? "local-user-1";

  const profileQuery = useQuery({
    queryKey: ["profile", userId],
    queryFn: () => dataStore.profiles.getProfile(userId),
  });
  const displayName = profileQuery.data?.displayName ?? sessionQuery.data?.email ?? "VEIL Member";

  const dashboardQuery = useQuery({
    queryKey: ["mobile-dashboard", userId],
    queryFn: async () => {
      const [balance, groups, pendingRequests, history, networkStatus] = await Promise.all([
        paymentGateway.getShieldedBalance("bsc-testnet", "USDT"),
        dataStore.groups.listGroups(userId),
        dataStore.requests.listPendingForUser(userId),
        paymentGateway.getPaymentHistory(),
        paymentGateway.getNetworkStatus("bsc-testnet"),
      ]);
      return { balance, groups, pendingRequests, history, networkStatus };
    },
  });

  const balance = dashboardQuery.data?.balance;
  const groups = dashboardQuery.data?.groups ?? [];
  const pendingRequests = dashboardQuery.data?.pendingRequests ?? [];
  const history = dashboardQuery.data?.history ?? [];
  const networkStatus = dashboardQuery.data?.networkStatus;

  const formattedBalance = balance
    ? formatMaskedAmount(balance.amountDecimal, balance.tokenSymbol, hideBalances)
    : formatMaskedAmount("0.00", "USDT", hideBalances);

  return (
    <ScreenContainer bottomPadding={FLOATING_DOCK_HEIGHT}>
      <VeilHeader displayName={displayName} />

      <HonestyBanner compact />

      <VeilCard variant="hero">
        <View style={styles.heroTop}>
          <VeilBadge
            label={
              networkStatus?.operational
                ? "Shielded • Live Network"
                : "Shielded • Local Preview"
            }
            tone={networkStatus?.operational ? "shielded" : "warning"}
            dot
          />
          <Pressable
            onPress={toggleHideBalances}
            accessibilityRole="button"
            accessibilityLabel={hideBalances ? "Reveal shielded balance" : "Mask shielded balance"}
            style={({ pressed }) => [
              styles.maskButton,
              { backgroundColor: theme.surfaceContainerHigh },
              pressed && { opacity: 0.75 },
            ]}
          >
            <Text style={[styles.maskText, { color: theme.onSurface }]}>
              {hideBalances ? "Show" : "Hide"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.balanceBlock}>
          <Text style={[styles.heroOverline, { color: theme.outline }]}>SHIELDED BALANCE</Text>
          <Text style={[styles.heroAmount, { color: theme.onHeroCard }]}>{formattedBalance}</Text>
          <Text style={[styles.heroCaption, { color: theme.outline }]} numberOfLines={1}>
            {payAddress
              ? `Pay Address: ${payAddress.slice(0, 14)}…${payAddress.slice(-8)}`
              : "Unlock keyring in Onboarding to derive Pay Address"}
          </Text>
        </View>

        <View style={styles.heroCtaRow}>
          <VeilButton
            label="Send Shielded"
            variant="heroInverse"
            size="sm"
            onPress={() => router.push("/pay")}
            style={styles.flexOne}
          />
          <VeilButton
            label={payAddress ? "Wallet Ready" : "Unlock Wallet"}
            variant="secondary"
            size="sm"
            onPress={() => router.push("/onboarding")}
            style={styles.flexOne}
          />
        </View>
      </VeilCard>

      <View style={styles.quickGrid}>
        {[
          { label: "Send", glyph: "↗", onPress: () => router.push("/pay") },
          { label: "Request", glyph: "↙", onPress: () => router.push("/(tabs)/requests") },
          { label: "Split", glyph: "÷", onPress: () => router.push("/pay?mode=split") },
          { label: "Invite", glyph: "✦", onPress: () => router.push("/(tabs)/groups") },
        ].map((action) => (
          <Pressable
            key={action.label}
            onPress={action.onPress}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.quickItem,
              {
                backgroundColor: theme.surfaceContainerLow,
                borderColor: theme.outlineVariant,
              },
              pressed && { opacity: 0.78 },
            ]}
          >
            <View style={[styles.quickIcon, { backgroundColor: theme.primaryContainer }]}>
              <Text style={[styles.quickGlyph, { color: theme.primary }]}>{action.glyph}</Text>
            </View>
            <Text style={[styles.quickLabel, { color: theme.onSurface }]}>{action.label}</Text>
          </Pressable>
        ))}
      </View>

      {pendingRequests.length > 0 ? (
        <VeilCard
          variant="outlined"
          style={{
            borderColor: theme.warning,
            backgroundColor: theme.warningContainer,
          }}
        >
          <View style={styles.rowBetween}>
            <View style={styles.flexOne}>
              <Text style={[styles.sectionHead, { color: theme.onSurface }]}>
                {pendingRequests.length} Pending Split Request
                {pendingRequests.length > 1 ? "s" : ""}
              </Text>
              <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
                Next due: {pendingRequests[0]?.amount} {pendingRequests[0]?.token}
              </Text>
            </View>
            <VeilButton
              label="Pay now"
              size="sm"
              onPress={() =>
                router.push(
                  `/pay?groupId=${encodeURIComponent(pendingRequests[0]?.groupId ?? "")}&requestId=${encodeURIComponent(pendingRequests[0]?.id ?? "")}&amount=${encodeURIComponent(pendingRequests[0]?.amount ?? "")}`,
                )
              }
            />
          </View>
        </VeilCard>
      ) : null}

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionHead, { color: theme.onSurface }]}>Private Groups</Text>
          <Pressable onPress={() => router.push("/(tabs)/groups")}>
            <Text style={[styles.linkText, { color: theme.primary }]}>See all</Text>
          </Pressable>
        </View>

        {groups.length === 0 ? (
          <EmptyState
            title="No private groups yet"
            message="Create a group and share a WhatsApp invitation link to split expenses privately."
            actionLabel="Create Group"
            onAction={() => router.push("/(tabs)/groups")}
          />
        ) : (
          <View style={styles.listGap}>
            {groups.slice(0, 3).map((group) => (
              <VeilCard
                key={group.id}
                onPress={() => router.push(`/group/${encodeURIComponent(group.id)}`)}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.itemTitle, { color: theme.onSurface }]}>
                      {group.name}
                    </Text>
                    <Text
                      style={[styles.caption, { color: theme.onSurfaceVariant }]}
                      numberOfLines={1}
                    >
                      {group.description ?? `${group.network.toUpperCase()} • ${group.token}`}
                    </Text>
                  </View>
                  <VeilBadge
                    label={`Target ${group.contributionTarget} ${group.token}`}
                    tone="neutral"
                  />
                </View>
              </VeilCard>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionHead, { color: theme.onSurface }]}>Recent Activity</Text>
          <Pressable onPress={() => router.push("/(tabs)/activity")}>
            <Text style={[styles.linkText, { color: theme.primary }]}>Full log</Text>
          </Pressable>
        </View>

        {history.length === 0 ? (
          <EmptyState
            title="No recent activity"
            message="Prepared or local-test shielded payments appear here with honest verification badges."
          />
        ) : (
          <View style={styles.listGap}>
            {history.slice(0, 3).map((entry) => (
              <VeilCard key={entry.id} onPress={() => router.push("/(tabs)/activity")}>
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.itemTitle, { color: theme.onSurface }]}>
                      {entry.title}
                    </Text>
                    <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
                      {entry.subtitle} • {new Date(entry.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={styles.rightAlign}>
                    <Text style={[styles.amountMono, { color: theme.onSurface }]}>
                      {formatMaskedAmount(entry.amountDecimal, entry.tokenSymbol, hideBalances)}
                    </Text>
                    <VeilBadge
                      label={entry.status === "local_simulated" ? "Local Test" : entry.status}
                      tone={entry.status === "confirmed" ? "shielded" : "warning"}
                    />
                  </View>
                </View>
              </VeilCard>
            ))}
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  maskButton: {
    paddingHorizontal: veilSpacing.md,
    paddingVertical: veilSpacing.xxs + 2,
    borderRadius: veilRadii.pill,
  },
  maskText: {
    ...veilTypography.micro,
    fontWeight: "600",
  },
  balanceBlock: {
    gap: 4,
    paddingVertical: veilSpacing.xs,
  },
  heroOverline: {
    ...veilTypography.micro,
    letterSpacing: 1.2,
  },
  heroAmount: {
    ...veilTypography.display,
    fontVariant: ["tabular-nums"],
  },
  heroCaption: {
    ...veilTypography.caption,
  },
  heroCtaRow: {
    flexDirection: "row",
    gap: veilSpacing.sm,
  },
  flexOne: {
    flex: 1,
  },
  quickGrid: {
    flexDirection: "row",
    gap: veilSpacing.sm,
  },
  quickItem: {
    flex: 1,
    borderWidth: 1,
    borderRadius: veilRadii.lg,
    paddingVertical: veilSpacing.md,
    alignItems: "center",
    gap: veilSpacing.xs,
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: veilRadii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  quickGlyph: {
    fontSize: 16,
    fontWeight: "700",
  },
  quickLabel: {
    ...veilTypography.caption,
    fontWeight: "600",
  },
  section: {
    gap: veilSpacing.sm,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: veilSpacing.sm,
  },
  sectionHead: {
    ...veilTypography.titleLg,
  },
  linkText: {
    ...veilTypography.caption,
    fontWeight: "600",
  },
  listGap: {
    gap: veilSpacing.sm,
  },
  itemTitle: {
    ...veilTypography.headline,
  },
  caption: {
    ...veilTypography.caption,
  },
  rightAlign: {
    alignItems: "flex-end",
    gap: 4,
  },
  amountMono: {
    ...veilTypography.monoSm,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
});
