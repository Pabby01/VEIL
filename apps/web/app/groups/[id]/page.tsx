"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  executePreparedPayment,
  formatPaymentError,
  preparePaymentWithFee,
} from "@veil/payments";
import {
  buildInvitationUrl,
  buildWhatsAppInviteShareUrl,
  generateInviteToken,
  hashInvitationToken,
} from "@veil/shared";
import { motion } from "framer-motion";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AnimatedNumber } from "../../../components/AnimatedNumber";
import { CopyIcon } from "../../../components/DashboardIcons";
import { VeilDialog } from "../../../components/VeilDialog";
import { useWebApp } from "../../../components/WebAppProvider";
import { WebAuthDialog } from "../../../components/WebAuthDialog";
import { WebShell } from "../../../components/WebShell";

export default function WebGroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { dataStore, paymentGateway } = useWebApp();

  const [reqOpen, setReqOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [reqAmount, setReqAmount] = useState("");
  const [inviteModal, setInviteModal] = useState<{ inviteUrl: string; whatsappUrl: string } | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [recipients, setRecipients] = useState<Array<{ payAddress: string; amount: string }>>([
    { payAddress: "", amount: "" },
  ]);
  const [settleFeedback, setSettleFeedback] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["web-session"],
    queryFn: () => dataStore.auth.getSession(),
  });
  const userId = sessionQuery.data?.userId;

  const detailQuery = useQuery({
    queryKey: ["web-group-detail", id],
    enabled: Boolean(id),
    queryFn: async () => {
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
      if (!userId) throw new Error("Sign in first.");
      if (!detailQuery.data?.group) throw new Error("Group missing");
      if (!Number(reqAmount) || Number(reqAmount) <= 0) throw new Error("Enter a positive amount.");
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
      setReqAmount("");
      setReqOpen(false);
    },
  });

  const attestMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Sign in first.");
      if (!detailQuery.data?.group) throw new Error("Group missing");
      return dataStore.attestations.submitSelfAttestation({
        groupId: detailQuery.data.group.id,
        userId,
        evidenceReference: `web-self-${Date.now()}`,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["web-group-detail", id] });
    },
  });

  const settleMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Sign in first.");
      if (!detailQuery.data?.group) throw new Error("Group missing.");
      const clean = recipients
        .map((r) => ({ payAddress: r.payAddress.trim(), amountDecimal: r.amount.trim() }))
        .filter((r) => r.payAddress.length > 0 && Number(r.amountDecimal) > 0);
      if (clean.length === 0) {
        throw new Error("Add at least one recipient VEIL ID and positive amount.");
      }

      const prep = await preparePaymentWithFee(paymentGateway, {
        network: detailQuery.data.group.network,
        tokenSymbol: detailQuery.data.group.token,
        recipients: clean,
        note: `Settlement: ${detailQuery.data.group.name}`,
        idempotencyKey: `veil-settle-${detailQuery.data.group.id}-${Date.now()}`,
      });
      const result = await executePreparedPayment(paymentGateway, prep.preparation);
      await dataStore.settlements.createSettlement({
        groupId: detailQuery.data.group.id,
        createdBy: userId,
        recipients: clean.map((r) => ({
          recipientReference: r.payAddress,
          amount: r.amountDecimal,
        })),
      });
      await dataStore.transactions.recordReference({
        userId,
        groupId: detailQuery.data.group.id,
        requestId: result.requestId,
        network: detailQuery.data.group.network,
        tokenSymbol: detailQuery.data.group.token,
        direction: "sent",
        title: `Settlement · ${detailQuery.data.group.name}`,
        status: result.status,
        isAuthoritative: result.isAuthoritativeOnChain,
        onChainTxHash: null,
      });
      return result;
    },
    onSuccess: async (res) => {
      setSettleFeedback(
        `Settlement saved (${res.status === "local_simulated" ? "Preview Only" : res.status}).`,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["web-group-detail", id] }),
        queryClient.invalidateQueries({ queryKey: ["web-dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["web-activity"] }),
      ]);
    },
    onError: (err) => {
      setSettleFeedback(formatPaymentError(err).message);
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
  const settlements = detailQuery.data?.settlements ?? [];
  const completedCount = summary.verifiedCount + summary.selfAttestedCount;
  const pct =
    summary.totalMembers > 0
      ? Math.min(100, Math.round((completedCount / summary.totalMembers) * 100))
      : 0;

  const handleInvite = async () => {
    if (!group) return;
    if (!userId) {
      setAuthOpen(true);
      return;
    }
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
    const wa = buildWhatsAppInviteShareUrl({ groupName: group.name, inviteUrl: built });
    setCopiedInvite(false);
    setInviteModal({ inviteUrl: built, whatsappUrl: wa });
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
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              onClick={() => {
                if (!userId) {
                  setAuthOpen(true);
                  return;
                }
                setReqOpen(true);
              }}
            >
              + Request Split
            </button>
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              onClick={() => {
                if (!userId) {
                  setAuthOpen(true);
                  return;
                }
                setSettleFeedback(null);
                setSettleOpen(true);
              }}
            >
              Settle Split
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
                <AnimatedNumber from={0} to={pct} suffix="%" duration={0.9} /> attested (
                {completedCount}/{summary.totalMembers})
              </span>
            </div>
            <div className="veil-display veil-num" style={{ fontSize: 38, fontWeight: 700 }}>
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
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  height: "100%",
                  background: "var(--brand-crimson)",
                }}
              />
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                className="veil-btn veil-btn-hero"
                style={{ minHeight: 38, fontSize: 13 }}
                disabled={attestMutation.isPending}
                onClick={() => {
                  if (!userId) {
                    setAuthOpen(true);
                    return;
                  }
                  attestMutation.mutate();
                }}
              >
                {attestMutation.isPending ? "Recording..." : "Mark My Share Paid"}
              </button>
              <button
                type="button"
                className="veil-btn"
                style={{ minHeight: 38, fontSize: 13, background: "var(--hero-pill)", color: "var(--hero-fg)" }}
                onClick={() => {
                  if (!userId) {
                    setAuthOpen(true);
                    return;
                  }
                  setSettleFeedback(null);
                  setSettleOpen(true);
                }}
              >
                Settle Multi-Recipient Split
              </button>
            </div>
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

              <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 8 }}>
                Settlements ({settlements.length})
              </h3>
              {settlements.length === 0 ? (
                <p style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
                  No multi-recipient settlements created for this pool yet.
                </p>
              ) : (
                settlements.map((s) => (
                  <div
                    key={s.id}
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
                      <div style={{ fontWeight: 600, fontSize: 14 }}>
                        {s.recipients.length} recipient{s.recipients.length === 1 ? "" : "s"}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                        {new Date(s.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span className="veil-badge veil-badge-neutral">{s.status}</span>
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
            placeholder="25.00"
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
          {createRequestMutation.isPending ? "Publishing..." : "Publish Request"}
        </button>
      </VeilDialog>

      <VeilDialog
        open={settleOpen}
        title="Settle Multi-Recipient Split"
        onClose={() => setSettleOpen(false)}
      >
        <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
          {paymentGateway.mode === "local_dev_simulation"
            ? "Preview mode active: settlement records are saved locally and not settled on-chain."
            : "Distribute group funds across multiple shielded recipients in one transaction."}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {recipients.map((rec, idx) => (
            <div key={idx} className="veil-grid-2">
              <input
                className="veil-input veil-mono"
                placeholder={`Recipient ${idx + 1} VEIL ID`}
                value={rec.payAddress}
                onChange={(e) =>
                  setRecipients((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, payAddress: e.target.value } : row)),
                  )
                }
              />
              <input
                className="veil-input veil-mono"
                placeholder={`Amount (${group?.token ?? "USDT"})`}
                value={rec.amount}
                onChange={(e) =>
                  setRecipients((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, amount: e.target.value } : row)),
                  )
                }
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          className="veil-btn veil-btn-secondary"
          style={{ minHeight: 38, fontSize: 13 }}
          onClick={() => setRecipients((prev) => [...prev, { payAddress: "", amount: "" }])}
        >
          + Add Another Recipient
        </button>

        {settleFeedback ? (
          <p style={{ fontSize: 13, color: "var(--warning)" }}>{settleFeedback}</p>
        ) : null}

        <button
          type="button"
          className="veil-btn veil-btn-primary"
          disabled={settleMutation.isPending}
          onClick={() => settleMutation.mutate()}
        >
          {settleMutation.isPending
            ? "Settling..."
            : paymentGateway.mode === "local_dev_simulation"
              ? "Save Preview Settlement"
              : "Execute Shielded Settlement"}
        </button>
      </VeilDialog>

      <VeilDialog
        open={inviteModal !== null}
        title="Share WhatsApp Group Invite"
        onClose={() => setInviteModal(null)}
      >
        {inviteModal ? (
          <>
            <div
              className="veil-mono"
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                background: "var(--bg-canvas)",
                border: "1px solid var(--border-subtle)",
                fontSize: 12,
                wordBreak: "break-all",
              }}
            >
              {inviteModal.inviteUrl}
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                className="veil-btn veil-btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  if (typeof navigator !== "undefined" && navigator.clipboard) {
                    void navigator.clipboard.writeText(inviteModal.inviteUrl);
                    setCopiedInvite(true);
                    setTimeout(() => setCopiedInvite(false), 1800);
                  }
                }}
              >
                <CopyIcon />
                <span>{copiedInvite ? "Copied ✓" : "Copy Link"}</span>
              </button>
              <a
                href={inviteModal.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="veil-btn veil-btn-primary"
                style={{ flex: 1 }}
              >
                Open WhatsApp
              </a>
            </div>
          </>
        ) : null}
      </VeilDialog>

      <WebAuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </WebShell>
  );
}
