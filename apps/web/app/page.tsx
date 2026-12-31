"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  executePreparedPayment,
  formatPaymentError,
  preparePaymentWithFee,
} from "@veil/payments";
import { formatMaskedAmount } from "@veil/shared";
import Link from "next/link";
import { useState } from "react";
import { VeilDialog } from "../components/VeilDialog";
import { useWebApp } from "../components/WebAppProvider";
import { WebShell } from "../components/WebShell";

export default function WebDashboardPage() {
  const queryClient = useQueryClient();
  const { dataStore, paymentGateway, hideBalances, toggleHideBalances } = useWebApp();

  const [payOpen, setPayOpen] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [payFeedback, setPayFeedback] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["web-session"],
    queryFn: () => dataStore.auth.getSession(),
  });
  const userId = sessionQuery.data?.userId;

  const dashboardQuery = useQuery({
    queryKey: ["web-dashboard", userId],
    queryFn: async () => {
      const [balance, groups, requests, history, networkStatus] = await Promise.all([
        paymentGateway.getShieldedBalance("bsc-testnet", "USDT"),
        userId ? dataStore.groups.listGroups(userId) : Promise.resolve([]),
        userId ? dataStore.requests.listPendingForUser(userId) : Promise.resolve([]),
        paymentGateway.getPaymentHistory(),
        paymentGateway.getNetworkStatus("bsc-testnet"),
      ]);
      return { balance, groups, requests, history, networkStatus };
    },
  });

  const testPayMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Sign in via Settings first.");
      if (!recipient.trim()) throw new Error("Enter a recipient VEIL ID.");
      if (!Number(amount) || Number(amount) <= 0) throw new Error("Enter a positive amount.");
      const summary = await preparePaymentWithFee(paymentGateway, {
        network: "bsc-testnet",
        tokenSymbol: "USDT",
        recipients: [{ payAddress: recipient.trim(), amountDecimal: amount.trim() }],
        note: memo.trim() || undefined,
        idempotencyKey: `veil-web-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      });
      const result = await executePreparedPayment(paymentGateway, summary.preparation);
      await dataStore.transactions.recordReference({
        userId,
        groupId: null,
        requestId: result.requestId,
        network: "bsc-testnet",
        tokenSymbol: "USDT",
        direction: "sent",
        title: memo.trim() || "Private Payment",
        status: result.status,
        isAuthoritative: result.isAuthoritativeOnChain,
        onChainTxHash: null,
      });
      return result;
    },
    onSuccess: async (res) => {
      setPayFeedback(
        `Recorded ${res.status} (${res.requestId}). Is authoritative on-chain: ${res.isAuthoritativeOnChain ? "Yes" : "No (Local Test Only)"}.`,
      );
      await queryClient.invalidateQueries({ queryKey: ["web-dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["web-activity"] });
    },
    onError: (err) => {
      setPayFeedback(formatPaymentError(err).message);
    },
  });

  const balance = dashboardQuery.data?.balance;
  const groups = dashboardQuery.data?.groups ?? [];
  const requests = dashboardQuery.data?.requests ?? [];
  const history = dashboardQuery.data?.history ?? [];

  return (
    <WebShell
      title="Overview"
      subtitle="Privacy-first social payments on BNB Smart Chain via Anoma"
      action={
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/groups" className="veil-btn veil-btn-secondary">
            Manage Groups
          </Link>
          <button
            type="button"
            className="veil-btn veil-btn-primary"
            onClick={() => {
              setPayFeedback(null);
              setPayOpen(true);
            }}
          >
            Preview Shielded Send
          </button>
        </div>
      }
    >
      <section className="veil-card-hero" aria-label="Shielded balance summary">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span className="veil-badge veil-badge-shielded">
            {dashboardQuery.data?.networkStatus.operational
              ? "Anoma Live Network"
              : "Local Test Adapter"}
          </span>
          <button
            type="button"
            onClick={toggleHideBalances}
            className="veil-btn"
            aria-label={hideBalances ? "Show balance" : "Hide balance"}
            style={{
              minHeight: 36,
              width: 36,
              padding: 0,
              background: "var(--hero-pill)",
              color: "var(--hero-fg)",
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
              {hideBalances ? <line x1="3" y1="3" x2="21" y2="21" /> : null}
            </svg>
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "var(--hero-muted)",
            }}
          >
            SHIELDED BALANCE
          </span>
          <div className="veil-display veil-num" style={{ fontSize: 40, fontWeight: 700 }}>
            {balance
              ? formatMaskedAmount(balance.amountDecimal, balance.tokenSymbol, hideBalances)
              : formatMaskedAmount("0.00", "USDT", hideBalances)}
          </div>
          <p style={{ fontSize: 13, color: "var(--hero-muted)" }}>
            Mobile device SecureStore holds your Anoma spending keys; Web tracks shared pools and
            test previews safely.
          </p>
        </div>
      </section>

      <div className="veil-grid-3">
        <div className="veil-card">
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>Active Groups</p>
          <p className="veil-display veil-num" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
            {groups.length}
          </p>
        </div>
        <div className="veil-card">
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>Pending Split Requests</p>
          <p className="veil-display veil-num" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
            {requests.length}
          </p>
        </div>
        <div className="veil-card">
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>Recorded Entries</p>
          <p className="veil-display veil-num" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
            {history.length}
          </p>
        </div>
      </div>

      <div className="veil-grid-2">
        <section className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Private Groups</h2>
            <Link href="/groups" style={{ fontSize: 13, color: "var(--brand-crimson)", fontWeight: 600 }}>
              View all
            </Link>
          </div>
          {groups.length === 0 ? (
            <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
              No groups created yet. Launch one to share WhatsApp invites.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {groups.slice(0, 4).map((group) => (
                <Link
                  key={group.id}
                  href={`/groups/${encodeURIComponent(group.id)}`}
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{group.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {group.network.toUpperCase()} • Target {group.contributionTarget} {group.token}
                    </div>
                  </div>
                  <span className="veil-badge veil-badge-neutral">{group.status}</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Recent Activity</h2>
            <Link href="/activity" style={{ fontSize: 13, color: "var(--brand-crimson)", fontWeight: 600 }}>
              Full log
            </Link>
          </div>
          {history.length === 0 ? (
            <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
              No recent local or authoritative entries recorded.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {history.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {item.subtitle}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="veil-mono" style={{ fontWeight: 600 }}>
                      {formatMaskedAmount(item.amountDecimal, item.tokenSymbol, hideBalances)}
                    </div>
                    <span className="veil-badge veil-badge-warning">
                      {item.status === "local_simulated" ? "Local Test" : item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <VeilDialog
        open={payOpen}
        title="Send Payment"
        onClose={() => setPayOpen(false)}
      >
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          {paymentGateway.mode === "local_dev_simulation"
            ? "Workspace is in preview mode; transfers saved here are not settled on-chain."
            : "Private peer-to-peer transfer powered by Anoma."}
        </p>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          Recipient VEIL ID
          <input
            className="veil-input veil-mono"
            placeholder="Paste recipient VEIL ID"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          Amount (USDT)
          <input
            className="veil-input veil-mono"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          Memo
          <input
            className="veil-input"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
        </label>
        {payFeedback ? (
          <p style={{ fontSize: 13, color: "var(--warning)" }}>{payFeedback}</p>
        ) : null}
        <button
          type="button"
          className="veil-btn veil-btn-primary"
          disabled={testPayMutation.isPending}
          onClick={() => testPayMutation.mutate()}
        >
          {testPayMutation.isPending ? "Simulating..." : "Run Local Test Submission"}
        </button>
      </VeilDialog>
    </WebShell>
  );
}
