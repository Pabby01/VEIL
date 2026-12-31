import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { EmptyState } from "../../components/EmptyState";
import { ErrorState } from "../../components/ErrorState";
import { FLOATING_DOCK_HEIGHT } from "../../components/FloatingDock";
import { ScreenContainer } from "../../components/ScreenContainer";
import { VeilBadge } from "../../components/VeilBadge";
import { VeilButton } from "../../components/VeilButton";
import { VeilCard } from "../../components/VeilCard";
import { VeilHeader } from "../../components/VeilHeader";
import { VeilInput } from "../../components/VeilInput";
import { VeilModal } from "../../components/VeilModal";
import { useVeilTheme } from "../../providers/themeStore";
import { useVeilServices } from "../../providers/veilServices";
import { shareContributionRequestViaWhatsApp } from "../../services/whatsappService";

export default function RequestsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useVeilTheme();
  const { dataStore } = useVeilServices();

  const [tab, setTab] = useState<"open" | "completed" | "all">("open");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [amount, setAmount] = useState("25");
  const [token, setToken] = useState("USDT");
  const [dueDays, setDueDays] = useState("3");
  const [formError, setFormError] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["session"],
    queryFn: () => dataStore.auth.getSession(),
  });
  const userId = sessionQuery.data?.userId ?? "local-user-1";

  const groupsQuery = useQuery({
    queryKey: ["groups", userId],
    queryFn: () => dataStore.groups.listGroups(userId),
  });

  const requestsQuery = useQuery({
    queryKey: ["all-requests", userId],
    queryFn: async () => {
      const groups = await dataStore.groups.listGroups(userId);
      const lists = await Promise.all(groups.map((g) => dataStore.requests.listForGroup(g.id)));
      return {
        groups,
        requests: lists.flat(),
      };
    },
  });

  const createRequestMutation = useMutation({
    mutationFn: async () => {
      const targetGroup =
        selectedGroupId || requestsQuery.data?.groups[0]?.id || groupsQuery.data?.[0]?.id;
      if (!targetGroup) {
        throw new Error("Create a group first before creating a payment request.");
      }
      const days = Math.max(1, Number(dueDays) || 3);
      return dataStore.requests.createRequest({
        groupId: targetGroup,
        createdBy: userId,
        amount: amount.trim(),
        token: token.trim().toUpperCase() || "USDT",
        dueAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["all-requests"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-dashboard"] });
      setModalOpen(false);
      setFormError(null);
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Could not create request.");
    },
  });

  const groups = requestsQuery.data?.groups ?? groupsQuery.data ?? [];
  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
  const allRequests = requestsQuery.data?.requests ?? [];

  const filteredRequests = allRequests.filter((req) => {
    if (tab === "open") return req.status === "open";
    if (tab === "completed") return req.status === "fulfilled" || req.status === "cancelled";
    return true;
  });

  const handleShareRequest = async (req: (typeof allRequests)[number]) => {
    setShareNote(null);
    const groupName = groupNameById.get(req.groupId) ?? "VEIL Group";
    const opened = await shareContributionRequestViaWhatsApp({
      groupId: req.groupId,
      groupName,
      amount: req.amount,
      tokenSymbol: req.token,
      requestId: req.id,
      dueAtIso: req.dueAt ?? undefined,
    });
    if (!opened) {
      setShareNote(
        `WhatsApp is unavailable here. Deep link: veil://contribute?groupId=${req.groupId}&requestId=${req.id}`,
      );
    }
  };

  return (
    <ScreenContainer bottomPadding={FLOATING_DOCK_HEIGHT}>
      <VeilHeader
        title="Payment Requests"
        subtitle="Split shares & shareable links"
        rightActionLabel="+ Create"
        onRightAction={() => setModalOpen(true)}
      />

      {shareNote ? (
        <VeilCard variant="outlined">
          <Text style={[styles.caption, { color: theme.secondary }]} selectable>
            {shareNote}
          </Text>
        </VeilCard>
      ) : null}

      <View
        style={[
          styles.segmented,
          { backgroundColor: theme.surfaceContainerLow, borderColor: theme.outlineVariant },
        ]}
      >
        {(
          [
            { key: "open", label: "Open" },
            { key: "completed", label: "Completed" },
            { key: "all", label: "All" },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={[styles.segmentItem, active && { backgroundColor: theme.primary }]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  { color: active ? theme.onPrimary : theme.onSurfaceVariant },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {filteredRequests.length === 0 ? (
        <EmptyState
          title="No requests in this view"
          message="Create a split or contribution request and share it directly to your WhatsApp group."
          actionLabel="Create Request"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <View style={styles.listGap}>
          {filteredRequests.map((req) => (
            <VeilCard key={req.id}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={[styles.title, { color: theme.onSurface }]}>
                    {groupNameById.get(req.groupId) ?? "Private Group"}
                  </Text>
                  <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
                    {req.dueAt
                      ? `Due ${new Date(req.dueAt).toLocaleDateString()}`
                      : "Flexible due date"}
                  </Text>
                </View>
                <View style={styles.rightAlign}>
                  <Text style={[styles.amountMono, { color: theme.onSurface }]}>
                    {req.amount} {req.token}
                  </Text>
                  <VeilBadge
                    label={req.status.toUpperCase()}
                    tone={req.status === "fulfilled" ? "shielded" : "warning"}
                  />
                </View>
              </View>

              <View style={styles.actionsRow}>
                {req.status === "open" ? (
                  <VeilButton
                    label="Settle Shielded"
                    size="sm"
                    onPress={() =>
                      router.push(
                        `/pay?groupId=${encodeURIComponent(req.groupId)}&requestId=${encodeURIComponent(req.id)}&amount=${encodeURIComponent(req.amount)}`,
                      )
                    }
                    style={styles.flexOne}
                  />
                ) : null}
                <VeilButton
                  label="Share WhatsApp"
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    void handleShareRequest(req);
                  }}
                  style={styles.flexOne}
                />
              </View>
            </VeilCard>
          ))}
        </View>
      )}

      <VeilModal
        visible={modalOpen}
        title="New Contribution Request"
        onClose={() => setModalOpen(false)}
      >
        {formError ? <ErrorState message={formError} /> : null}
        <Text style={[styles.label, { color: theme.onSurfaceVariant }]}>Select group</Text>
        <View style={styles.groupChips}>
          {groups.map((g) => {
            const picked = (selectedGroupId || groups[0]?.id) === g.id;
            return (
              <Pressable
                key={g.id}
                onPress={() => setSelectedGroupId(g.id)}
                style={[
                  styles.groupChip,
                  {
                    backgroundColor: picked ? theme.primaryContainer : theme.surface,
                    borderColor: picked ? theme.primary : theme.outlineVariant,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.caption,
                    { color: picked ? theme.onSurface : theme.onSurfaceVariant, fontWeight: "600" },
                  ]}
                >
                  {g.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.actionsRow}>
          <View style={styles.flexOne}>
            <VeilInput
              label="Amount"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />
          </View>
          <View style={styles.flexOne}>
            <VeilInput
              label="Token"
              autoCapitalize="characters"
              value={token}
              onChangeText={setToken}
            />
          </View>
        </View>
        <VeilInput
          label="Due in (days)"
          keyboardType="number-pad"
          value={dueDays}
          onChangeText={setDueDays}
        />
        <VeilButton
          label="Publish Request"
          loading={createRequestMutation.isPending}
          onPress={() => {
            if (!Number(amount) || Number(amount) <= 0) {
              setFormError("Enter a valid positive amount.");
              return;
            }
            createRequestMutation.mutate();
          }}
        />
      </VeilModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: "row",
    borderRadius: veilRadii.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    borderRadius: veilRadii.pill,
    paddingVertical: veilSpacing.xs + 2,
    alignItems: "center",
  },
  segmentLabel: {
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
  actionsRow: {
    flexDirection: "row",
    gap: veilSpacing.sm,
  },
  label: {
    ...veilTypography.caption,
    fontWeight: "600",
  },
  groupChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: veilSpacing.xs,
  },
  groupChip: {
    borderWidth: 1,
    borderRadius: veilRadii.pill,
    paddingHorizontal: veilSpacing.md,
    paddingVertical: veilSpacing.xs,
  },
});
