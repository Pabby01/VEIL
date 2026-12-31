"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buildInvitationUrl,
  buildWhatsAppInviteShareUrl,
  generateInviteToken,
  hashInvitationToken,
} from "@veil/shared";
import { useParams } from "next/navigation";
import { useState } from "react";
import { VeilDialog } from "../../../components/VeilDialog";
import { useWebApp } from "../../../components/WebAppProvider";
import { WebShell } from "../../../components/WebShell";

export default function WebGroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { dataStore } = useWebApp();

  const [reqOpen, setReqOpen] = useState(false);
  const [reqAmount, setReqAmount] = useState("");
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["web-session"],
    queryFn: () => dataStore.auth.getSession(),
  });
  const userId = sessionQuery.data?.userId;

  const detailQuery = useQuery({
    queryKey: ["web-group-detail", id],
    enabled: Boolean(id),
    queryFn: async () => {
      const [group, members, summary, requests] = await Promise.all([
        dataStore.groups.getGroup(id),
        dataStore.members.listMembers(id),
        dataStore.attestations.getGroupSummary(id),
        dataStore.requests.listForGroup(id),
      ]);
      return { group, members, summary, requests };
    },
  });

  const createRequestMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Sign in via Settings first.");
      if (!detailQuery.data?.group) throw new Error("Group missing");
      return dataStore.requests.createRequest({
        groupId: detailQuery.data.group.id,
        createdBy: userId,
        amount: reqAmount.trim(),
        token: detailQuery.data.group.token,
        dueAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["web-group-detail", id] });
      await queryClient.invalidateQueries({ queryKey: ["web-requests"] });
      setReqOpen(false);
    },
  });

  const group = detailQuery.data?.group;
  const members = detailQuery.data?.members ?? [];
  const summary = detailQuery.data?.summary ?? {
    totalMembers: 0,
    verifiedCount: 0,
    selfAttestedCount: 0,
  };
  const requests = detailQuery.data?.requests ?? [];
  const completedCount = summary.verifiedCount + summary.selfAttestedCount;
  const pct =
    summary.totalMembers > 0
      ? Math.min(100, Math.round((completedCount / summary.totalMembers) * 100))
      : 0;

  const handleInvite = async () => {
    if (!group || !userId) return;
    const rawToken = generateInviteToken("veil_grp");
    await dataStore.invitations.createInvitation({
      groupId: group.id,
      createdBy: userId,
      tokenHash: hashInvitationToken(rawToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
    const base =
      typeof window !== "undefined" ? window.location.origin : "https://veil.example.com";
    const built = buildInvitationUrl({ webBaseUrl: base, token: rawToken });
    setInviteUrl(built);
    if (typeof window !== "undefined") {
      window.open(
        buildWhatsAppInviteShareUrl({ groupName: group.name, inviteUrl: built }),
        "_blank",
        "noopener,noreferrer",
      );
    }
  };

  return (
    <WebShell
      title={group?.name ?? "Group Pool"}
      subtitle={
        group
          ? `${group.network.toUpperCase()} • Target ${group.contributionTarget} ${group.token}`
          : "Loading group..."
      }
      action={
        group ? (
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              onClick={() => setReqOpen(true)}
            >
              + Request Split
            </button>
            <button
              type="button"
              className="veil-btn veil-btn-primary"
              onClick={() => {
                void handleInvite();
              }}
            >
              Invite via WhatsApp
            </button>
          </div>
        ) : null
      }
    >
      {!group ? (
        <div className="veil-card">Group details unavailable for this session.</div>
      ) : (
        <>
          <section className="veil-card-hero">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="veil-badge veil-badge-shielded">{group.status.toUpperCase()}</span>
              <span style={{ fontSize: 13, color: "var(--hero-muted)" }}>
                {completedCount} of {summary.totalMembers} attested
              </span>
            </div>
            <div className="veil-display veil-num" style={{ fontSize: 36, fontWeight: 700 }}>
              {group.contributionTarget} {group.token}
            </div>
            <div
              style={{
                height: 8,
                borderRadius: 9999,
                background: "var(--hero-pill)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: "100%",
                  background: "var(--brand-crimson)",
                }}
              />
            </div>
            {inviteUrl ? (
              <p className="veil-mono" style={{ fontSize: 12, wordBreak: "break-all" }}>
                Shareable link: {inviteUrl}
              </p>
            ) : null}
          </section>

          <div className="veil-grid-2">
            <section className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: 18, fontWeight: 700 }}>Members ({members.length})</h2>
                <span className="veil-badge veil-badge-shielded">Individual Amounts Hidden</span>
              </div>
              {members.map((m) => (
                <div
                  key={m.userId}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    borderRadius: 12,
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{m.displayName}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      @{m.username} • {m.role}
                    </div>
                  </div>
                  <span className="veil-badge veil-badge-neutral">{m.attestationStatus}</span>
                </div>
              ))}
            </section>

            <section className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                Contribution Requests ({requests.length})
              </h2>
              {requests.length === 0 ? (
                <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
                  No contribution requests created yet.
                </p>
              ) : (
                requests.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 12px",
                      borderRadius: 12,
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div className="veil-mono" style={{ fontWeight: 600 }}>
                      {r.amount} {r.token}
                    </div>
                    <span className="veil-badge veil-badge-warning">{r.status}</span>
                  </div>
                ))
              )}
            </section>
          </div>
        </>
      )}

      <VeilDialog
        open={reqOpen}
        title="Request Group Contribution"
        onClose={() => setReqOpen(false)}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          Amount ({group?.token ?? "USDT"})
          <input
            className="veil-input veil-mono"
            value={reqAmount}
            onChange={(e) => setReqAmount(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="veil-btn veil-btn-primary"
          disabled={createRequestMutation.isPending}
          onClick={() => createRequestMutation.mutate()}
        >
          Publish Request
        </button>
      </VeilDialog>
    </WebShell>
  );
}
