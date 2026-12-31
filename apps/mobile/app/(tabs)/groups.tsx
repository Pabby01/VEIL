import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { generateInviteToken, hashInvitationToken } from "@veil/shared";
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
import { shareGroupInviteViaWhatsApp } from "../../services/whatsappService";

export default function GroupsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useVeilTheme();
  const { dataStore } = useVeilServices();

  const [filter, setFilter] = useState<"all" | "active" | "settled">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState("");
  const [token, setToken] = useState("USDT");
  const [formError, setFormError] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["session"],
    queryFn: () => dataStore.auth.getSession(),
  });
  const userId = sessionQuery.data?.userId;

  const groupsQuery = useQuery({
    queryKey: ["groups", userId],
    enabled: Boolean(userId),
    queryFn: () => (userId ? dataStore.groups.listGroups(userId) : Promise.resolve([])),
  });

  const createGroupMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Sign in to create a group.");
      const created = await dataStore.groups.createGroup({
        creatorId: userId,
        name: name.trim(),
        description: description.trim() || null,
        contributionTarget: target.trim(),
        token: token.trim().toUpperCase() || "USDT",
        network: "bsc-testnet",
      });
      await dataStore.members.addMember({
        groupId: created.id,
        userId,
        role: "admin",
      });
      return created;
    },
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ["groups"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-dashboard"] });
      setModalOpen(false);
      setName("");
      setDescription("");
      setTarget("");
      setFormError(null);
      router.push(`/group/${encodeURIComponent(created.id)}`);
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Could not create group.");
    },
  });

  const handleQuickInvite = async (groupId: string, groupName: string) => {
    if (!userId) return;
    setShareNote(null);
    const rawToken = generateInviteToken("veil_grp");
    const tokenHash = hashInvitationToken(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await dataStore.invitations.createInvitation({
      groupId,
      createdBy: userId,
      tokenHash,
      expiresAt,
    });
    const opened = await shareGroupInviteViaWhatsApp({
      groupName,
      rawToken,
      inviterDisplayName: sessionQuery.data?.email ?? undefined,
    });
    if (!opened) {
      setShareNote(`WhatsApp is not installed here. Invite link token: ${rawToken}`);
    }
  };

  const groups = (groupsQuery.data ?? []).filter((g) =>
    filter === "all" ? true : g.status === filter,
  );

  return (
    <ScreenContainer bottomPadding={FLOATING_DOCK_HEIGHT}>
      <VeilHeader
        title="Groups"
        subtitle="Shared expenses & WhatsApp invites"
        rightActionLabel="+ New Group"
        onRightAction={() => setModalOpen(true)}
      />

      {shareNote ? (
        <VeilCard variant="outlined">
          <Text style={[styles.caption, { color: theme.secondary }]} selectable>
            {shareNote}
          </Text>
        </VeilCard>
      ) : null}

      <View style={styles.filterRow}>
        {(["all", "active", "settled"] as const).map((item) => {
          const active = filter === item;
          return (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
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
                {item === "all" ? "All" : item === "active" ? "Active" : "Settled"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {groupsQuery.isError ? (
        <ErrorState
          message="Could not load your groups."
          onRetry={() => {
            void groupsQuery.refetch();
          }}
        />
      ) : groups.length === 0 ? (
        <EmptyState
          title="No groups yet"
          message="Create a shared group and invite friends over WhatsApp in one tap."
          actionLabel="Create Group"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <View style={styles.listGap}>
          {groups.map((group) => (
            <VeilCard
              key={group.id}
              onPress={() => router.push(`/group/${encodeURIComponent(group.id)}`)}
            >
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={[styles.groupName, { color: theme.onSurface }]}>{group.name}</Text>
                  <Text
                    style={[styles.caption, { color: theme.onSurfaceVariant }]}
                    numberOfLines={2}
                  >
                    {group.description ?? "Private shared pool"}
                  </Text>
                </View>
                <VeilBadge
                  label={group.status.toUpperCase()}
                  tone={group.status === "settled" ? "shielded" : "neutral"}
                />
              </View>

              <View style={styles.metaRow}>
                <Text style={[styles.targetText, { color: theme.onSurface }]}>
                  Goal: {group.contributionTarget} {group.token}
                </Text>
              </View>

              <View style={styles.cardActions}>
                <VeilButton
                  label="Open Group"
                  size="sm"
                  onPress={() => router.push(`/group/${encodeURIComponent(group.id)}`)}
                  style={styles.flexOne}
                />
                <VeilButton
                  label="Invite on WhatsApp"
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    void handleQuickInvite(group.id, group.name);
                  }}
                  style={styles.flexOne}
                />
              </View>
            </VeilCard>
          ))}
        </View>
      )}

      <VeilModal visible={modalOpen} title="Create Group" onClose={() => setModalOpen(false)}>
        {formError ? <ErrorState message={formError} /> : null}
        <VeilInput
          label="Group name"
          placeholder="e.g. Summer Trip"
          value={name}
          onChangeText={setName}
        />
        <VeilInput
          label="Description (optional)"
          placeholder="Hotel, dinners, shared rides"
          value={description}
          onChangeText={setDescription}
        />
        <View style={styles.twoCol}>
          <View style={styles.flexOne}>
            <VeilInput
              label="Target amount"
              placeholder="0.00"
              keyboardType="decimal-pad"
              value={target}
              onChangeText={setTarget}
            />
          </View>
          <View style={styles.flexOne}>
            <VeilInput
              label="Currency"
              autoCapitalize="characters"
              value={token}
              onChangeText={setToken}
            />
          </View>
        </View>
        <VeilButton
          label="Create Group"
          loading={createGroupMutation.isPending}
          onPress={() => {
            if (!name.trim()) {
              setFormError("Please enter a group name.");
              return;
            }
            if (!Number(target) || Number(target) <= 0) {
              setFormError("Enter a positive target amount.");
              return;
            }
            createGroupMutation.mutate();
          }}
        />
      </VeilModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: "row",
    gap: veilSpacing.sm,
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
  groupName: {
    ...veilTypography.titleLg,
  },
  caption: {
    ...veilTypography.caption,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  targetText: {
    ...veilTypography.monoSm,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  cardActions: {
    flexDirection: "row",
    gap: veilSpacing.sm,
    marginTop: veilSpacing.xs,
  },
  twoCol: {
    flexDirection: "row",
    gap: veilSpacing.sm,
  },
});
