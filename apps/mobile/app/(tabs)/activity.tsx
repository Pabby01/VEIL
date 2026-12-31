import { useQuery } from "@tanstack/react-query";
import type { PaymentHistoryEntry } from "@veil/payments";
import { formatMaskedAmount } from "@veil/shared";
import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { EmptyState } from "../../components/EmptyState";
import { FLOATING_DOCK_HEIGHT } from "../../components/FloatingDock";
import { HonestyBanner } from "../../components/HonestyBanner";
import { ScreenContainer } from "../../components/ScreenContainer";
import { VeilBadge } from "../../components/VeilBadge";
import { VeilCard } from "../../components/VeilCard";
import { VeilHeader } from "../../components/VeilHeader";
import { VeilModal } from "../../components/VeilModal";
import { useVeilTheme } from "../../providers/themeStore";
import { useVeilServices } from "../../providers/veilServices";
import { useWalletStore } from "../../providers/walletStore";

export default function ActivityScreen() {
  const theme = useVeilTheme();
  const { dataStore, paymentGateway } = useVeilServices();
  const hideBalances = useWalletStore((s) => s.hideBalances);

  const [filter, setFilter] = useState<"all" | "local_simulated" | "confirmed" | "failed">("all");
  const [selected, setSelected] = useState<PaymentHistoryEntry | null>(null);

  const historyQuery = useQuery({
    queryKey: ["payment-history"],
    queryFn: async () => {
      const session = await dataStore.auth.getSession();
      const [gatewayHistory, storedRefs] = await Promise.all([
        paymentGateway.getPaymentHistory(),
        session ? dataStore.transactions.listForUser(session.userId) : Promise.resolve([]),
      ]);
      return { gatewayHistory, storedRefs };
    },
  });

  const entries = (historyQuery.data?.gatewayHistory ?? []).filter((entry) =>
    filter === "all" ? true : entry.status === filter,
  );

  const statusTone = (status: PaymentHistoryEntry["status"]) => {
    if (status === "confirmed") return "shielded" as const;
    if (status === "failed") return "danger" as const;
    return "warning" as const;
  };

  return (
    <ScreenContainer bottomPadding={FLOATING_DOCK_HEIGHT}>
      <VeilHeader title="Private Activity" subtitle="Zero-leak local & reference log" />

      <HonestyBanner />

      <View style={styles.filterRow}>
        {(
          [
            { key: "all", label: "All" },
            { key: "local_simulated", label: "Local Test" },
            { key: "confirmed", label: "Confirmed" },
            { key: "failed", label: "Failed" },
          ] as const
        ).map((item) => {
          const active = filter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active ? theme.primary : theme.surfaceContainerLow,
                  borderColor: active ? theme.primary : theme.outlineVariant,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? theme.onPrimary : theme.onSurfaceVariant },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {entries.length === 0 ? (
        <EmptyState
          title="No transactions match this filter"
          message="Shielded payments and local preview test submissions will appear here without exposing private keys."
        />
      ) : (
        <View style={styles.listGap}>
          {entries.map((entry) => (
            <VeilCard key={entry.id} onPress={() => setSelected(entry)}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={[styles.title, { color: theme.onSurface }]}>{entry.title}</Text>
                  <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
                    {entry.subtitle} • {new Date(entry.createdAt).toLocaleString()}
                  </Text>
                </View>
                <View style={styles.rightAlign}>
                  <Text style={[styles.amountMono, { color: theme.onSurface }]}>
                    {formatMaskedAmount(entry.amountDecimal, entry.tokenSymbol, hideBalances)}
                  </Text>
                  <VeilBadge
                    label={
                      entry.status === "local_simulated"
                        ? "LOCAL TEST ONLY"
                        : entry.status.toUpperCase()
                    }
                    tone={statusTone(entry.status)}
                    dot
                  />
                </View>
              </View>
            </VeilCard>
          ))}
        </View>
      )}

      <VeilModal
        visible={selected !== null}
        title="Transaction Details"
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <View style={styles.detailList}>
            <View style={styles.detailRow}>
              <Text style={[styles.detailKey, { color: theme.onSurfaceVariant }]}>Status</Text>
              <VeilBadge
                label={
                  selected.status === "local_simulated"
                    ? "Local Simulated (Not On-Chain)"
                    : selected.status
                }
                tone={statusTone(selected.status)}
                dot
              />
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailKey, { color: theme.onSurfaceVariant }]}>Amount</Text>
              <Text style={[styles.amountMono, { color: theme.onSurface }]}>
                {selected.amountDecimal} {selected.tokenSymbol}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailKey, { color: theme.onSurfaceVariant }]}>
                Authoritative
              </Text>
              <Text style={[styles.detailVal, { color: theme.onSurface }]}>
                {selected.isAuthoritativeOnChain ? "Yes (Chain Confirmed)" : "No (Local Test State)"}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailKey, { color: theme.onSurfaceVariant }]}>Reference ID</Text>
              <Text style={[styles.monoSmall, { color: theme.onSurfaceVariant }]} selectable>
                {selected.id}
              </Text>
            </View>
            <Text style={[styles.caption, { color: theme.outline }]}>
              {selected.isAuthoritativeOnChain
                ? `Confirmed on-chain${selected.onChainTxHash ? ` (${selected.onChainTxHash})` : ""}.`
                : "Local test-adapter record only. Anoma BSC Testnet infrastructure is currently blocked/unconfigured."}
            </Text>
          </View>
        ) : null}
      </VeilModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: veilSpacing.xs,
  },
  filterPill: {
    paddingHorizontal: veilSpacing.md,
    paddingVertical: veilSpacing.xs + 2,
    borderRadius: veilRadii.pill,
    borderWidth: 1,
  },
  filterText: {
    ...veilTypography.caption,
    fontWeight: "600",
  },
  listGap: {
    gap: veilSpacing.md,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: veilSpacing.sm,
  },
  flexOne: {
    flex: 1,
  },
  title: {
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
  detailList: {
    gap: veilSpacing.md,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: veilSpacing.sm,
  },
  detailKey: {
    ...veilTypography.caption,
  },
  detailVal: {
    ...veilTypography.caption,
    fontWeight: "600",
  },
  monoSmall: {
    ...veilTypography.monoSm,
    maxWidth: "60%",
  },
});
