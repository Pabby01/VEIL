import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { generateInviteToken, hashInvitationToken } from "@veil/shared";
import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { EmptyState } from "../../components/EmptyState";
import { ErrorState } from "../../components/ErrorState";
import { HonestyBanner } from "../../components/HonestyBanner";
import { LoadingState } from "../../components/LoadingState";
import { ScreenContainer } from "../../components/ScreenContainer";
import { VeilAvatar } from "../../components/VeilAvatar";
import { VeilBadge } from "../../components/VeilBadge";
import { VeilButton } from "../../components/VeilButton";
import { VeilCard } from "../../components/VeilCard";
import { VeilHeader } from "../../components/VeilHeader";
import { VeilInput } from "../../components/VeilInput";
import { VeilModal } from "../../components/VeilModal";
import { useVeilTheme } from "../../providers/themeStore";
import { useVeilServices } from "../../providers/veilServices";
import { shareGroupInviteViaWhatsApp } from "../../services/whatsappService";

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useVeilTheme();
  const { dataStore } = useVeilServices();

  const [requestOpen, setRequestOpen] = useState(false);
  const [reqAmount, setReqAmount] = useState("25");
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["session"],
    queryFn: () => dataStore.auth.getSession(),
  });
  const userId = sessionQuery.data?.userId ?? "local-user-1";

  const detailQuery = useQuery({
    queryKey: ["group-detail", id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error("Group ID missing");
      const [group, members, summary, requests, settlements] = await Promise.all([
        dataStore.groups.getGroup(id),
        dataStore.members.listMembers(id),
        dataStore.attestations.getGroupSummary(id),
        dataStore.requests.listForGroup(id),
        dataStore.settlements.listSettlements(id),
      ]);
      return { group, members, summary, requests, settlements };
    },
  });

  const createRequestMutation = useMutation({
    mutationFn: async () => {
      if (!detailQuery.data?.group) throw new Error("Group not loaded");
      return dataStore.requests.createRequest({
        groupId: detailQuery.data.group.id,
        createdBy: userId,
        amount: reqAmount.trim(),
        token: detailQuery.data.group.token,
        dueAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["group-detail", id] });
      await queryClient.invalidateQueries({ queryKey: ["all-requests"] });
      setRequestOpen(false);
      setFormError(null);
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Could not create split request.");
    },
  });

  if (detailQuery.isLoading) {
    return <LoadingState message="Loading private group pool..." />;
  }

  if (detailQuery.isError || !detailQuery.data?.group) {
    return (
      <ScreenContainer>
        <VeilHeader title="Group Details" showBack />
        <ErrorState
          title="Group not found"
          message="This private pool could not be loaded or you do not have membership access."
          onRetry={() => {
            void detailQuery.refetch();
          }}
        />
      </ScreenContainer>
    );
  }

  const { group, members, summary, requests, settlements } = detailQuery.data;
  const completedCount = summary.verifiedCount + summary.selfAttestedCount;
  const progressPct =
    summary.totalMembers > 0
      ? Math.min(100, Math.round((completedCount / summary.totalMembers) * 100))
      : 0;

  const handleInvite = async () => {
    setShareMessage(null);
    const rawToken = generateInviteToken("veil_grp");
    const tokenHash = hashInvitationToken(rawToken);
    await dataStore.invitations.createInvitation({
      groupId: group.id,
      createdBy: userId,
      tokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
    const opened = await shareGroupInviteViaWhatsApp({
      groupName: group.name,
      rawToken,
      inviterDisplayName: sessionQuery.data?.email ?? undefined,
    });
    if (!opened) {
      setShareMessage(`WhatsApp not detected. Share token: ${rawToken}`);
    }
  };

  return (
    <ScreenContainer>
      <VeilHeader
        title={group.name}
        subtitle={`${group.network.toUpperCase()} • ${group.token}`}
        showBack
      />

      <HonestyBanner compact />

      {shareMessage ? (
        <VeilCard variant="outlined">
          <Text style={[styles.caption, { color: theme.secondary }]} selectable>
            {shareMessage}
          </Text>
        </VeilCard>
      ) : null}

      <VeilCard variant="hero">
        <View style={styles.rowBetween}>
          <VeilBadge label={group.status.toUpperCase()} tone="shielded" dot />
          <Text style={[styles.heroMeta, { color: theme.outline }]}>
            {completedCount} of {summary.totalMembers} attested
          </Text>
        </View>

        <View style={styles.targetBlock}>
          <Text style={[styles.heroOverline, { color: theme.outline }]}>
            POOL CONTRIBUTION TARGET
          </Text>
          <Text style={[styles.heroAmount, { color: theme.onHeroCard }]}>
            {group.contributionTarget} {group.token}
          </Text>
          {group.description ? (
            <Text style={[styles.heroDesc, { color: theme.outline }]}>{group.description}</Text>
          ) : null}
        </View>

        <View style={[styles.progressTrack, { backgroundColor: theme.surfaceContainerHigh }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressPct}%`, backgroundColor: theme.primary },
            ]}
          />
        </View>

        <View style={styles.actionRow}>
          <VeilButton
            label="Contribute"
            variant="heroInverse"
            size="sm"
            onPress={() =>
              router.push(
                `/pay?groupId=${encodeURIComponent(group.id)}&amount=${encodeURIComponent(
                  group.contributionTarget,
                )}`,
              )
            }
            style={styles.flexOne}
          />
          <VeilButton
            label="WhatsApp Invite"
            variant="secondary"
            size="sm"
            onPress={() => {
              void handleInvite();
            }}
            style={styles.flexOne}
          />
        </View>
      </VeilCard>

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionHead, { color: theme.onSurface }]}>
            Members ({members.length})
          </Text>
          <VeilBadge label="Amounts Hidden" tone="shielded" />
        </View>

        <VeilCard variant="outlined">
          <View style={styles.memberList}>
            {members.map((member) => (
              <View key={member.userId} style={styles.memberRow}>
                <VeilAvatar name={member.displayName} size={36} shieldedDot />
                <View style={styles.flexOne}>
                  <Text style={[styles.memberName, { color: theme.onSurface }]}>
                    {member.displayName}
                  </Text>
                  <Text style={[styles.caption, { color: theme.outline }]}>
                    @{member.username} • {member.role}
                  </Text>
                </View>
                <VeilBadge
                  label={member.attestationStatus.replace("_", " ").toUpperCase()}
                  tone={member.attestationStatus === "pending" ? "neutral" : "shielded"}
                />
              </View>
            ))}
          </View>
        </VeilCard>
      </View>

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionHead, { color: theme.onSurface }]}>
            Split Requests ({requests.length})
          </Text>
          <VeilButton
            label="+ Request Split"
            variant="secondary"
            size="sm"
            onPress={() => setRequestOpen(true)}
          />
        </View>

        {requests.length === 0 ? (
          <EmptyState
            title="No split requests yet"
            message="Create a shared contribution request to notify members."
            actionLabel="Create Request"
            onAction={() => setRequestOpen(true)}
          />
        ) : (
          <View style={styles.listGap}>
            {requests.map((req) => (
              <VeilCard key={req.id}>
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.memberName, { color: theme.onSurface }]}>
                      {req.amount} {req.token}
                    </Text>
                    <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
                      {req.dueAt
                        ? `Due ${new Date(req.dueAt).toLocaleDateString()}`
                        : "Open contribution"}
                    </Text>
                  </View>
                  <VeilButton
                    label="Settle"
                    size="sm"
                    onPress={() =>
                      router.push(
                        `/pay?groupId=${encodeURIComponent(group.id)}&requestId=${encodeURIComponent(
                          req.id,
                        )}&amount=${encodeURIComponent(req.amount)}`,
                      )
                    }
                  />
                </View>
              </VeilCard>
            ))}
          </View>
        )}
      </View>

      {settlements.length > 0 ? (
        <View style={styles.section}>
          <Text style={[styles.sectionHead, { color: theme.onSurface }]}>
            Group Settlements ({settlements.length})
          </Text>
          <View style={styles.listGap}>
            {settlements.map((s) => (
              <VeilCard key={s.id} variant="outlined">
                <View style={styles.rowBetween}>
                  <Text style={[styles.memberName, { color: theme.onSurface }]}>
                    {s.recipients.length} recipient{s.recipients.length === 1 ? "" : "s"}
                  </Text>
                  <VeilBadge label={s.status.toUpperCase()} tone="neutral" />
                </View>
              </VeilCard>
            ))}
          </View>
        </View>
      ) : null}

      <VeilModal
        visible={requestOpen}
        title="Request Group Contribution"
        onClose={() => setRequestOpen(false)}
      >
        {formError ? <ErrorState message={formError} /> : null}
        <VeilInput
          label={`Amount (${group.token})`}
          keyboardType="decimal-pad"
          value={reqAmount}
          onChangeText={setReqAmount}
        />
        <VeilButton
          label="Publish Split Request"
          loading={createRequestMutation.isPending}
          onPress={() => {
            if (!Number(reqAmount) || Number(reqAmount) <= 0) {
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
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: veilSpacing.sm,
  },
  flexOne: {
    flex: 1,
  },
  heroMeta: {
    ...veilTypography.caption,
  },
  targetBlock: {
    gap: 4,
    paddingVertical: veilSpacing.xs,
  },
  heroOverline: {
    ...veilTypography.micro,
    letterSpacing: 1.1,
  },
  heroAmount: {
    ...veilTypography.display,
    fontVariant: ["tabular-nums"],
  },
  heroDesc: {
    ...veilTypography.caption,
  },
  progressTrack: {
    height: 8,
    borderRadius: veilRadii.pill,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: veilRadii.pill,
  },
  actionRow: {
    flexDirection: "row",
    gap: veilSpacing.sm,
    marginTop: veilSpacing.xs,
  },
  section: {
    gap: veilSpacing.sm,
  },
  sectionHead: {
    ...veilTypography.titleLg,
  },
  memberList: {
    gap: veilSpacing.md,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: veilSpacing.sm,
  },
  memberName: {
    ...veilTypography.headline,
  },
  caption: {
    ...veilTypography.caption,
  },
  listGap: {
    gap: veilSpacing.sm,
  },
});
