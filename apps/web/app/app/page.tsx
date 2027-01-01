"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  executePreparedPayment,
  formatPaymentError,
  preparePaymentWithFee,
} from "@veil/payments";
import { formatMaskedAmount } from "@veil/shared";
import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { AnimatedNumber } from "../../components/AnimatedNumber";
import {
  CopyIcon,
  EyeIcon,
  GroupsIcon,
  RequestsIcon,
  ShieldIcon,
} from "../../components/DashboardIcons";
import { Motion3DCard } from "../../components/Motion3DCard";
import { VeilDialog } from "../../components/VeilDialog";
import { useWebApp } from "../../components/WebAppProvider";
import { WebAuthDialog } from "../../components/WebAuthDialog";
import { WebShell } from "../../components/WebShell";

export default function WebDashboardPage() {
  const queryClient = useQueryClient();
  const { dataStore, paymentGateway, hideBalances, toggleHideBalances } = useWebApp();

  const [payOpen, setPayOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [payFeedback, setPayFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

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
      if (!userId) throw new Error("Please sign in to record or send payments.");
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
        `Saved ${res.status === "local_simulated" ? "Preview" : res.status} (${res.requestId}). On-chain settlement: ${res.isAuthoritativeOnChain ? "Yes" : "Preview Only"}.`,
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
  const isOperational = dashboardQuery.data?.networkStatus.operational ?? false;
  const isLoading = dashboardQuery.isLoading;

  const numericBalance = Number(balance?.amountDecimal ?? "0");
  const canAnimateBalance = !hideBalances && Number.isFinite(numericBalance) && numericBalance % 1 === 0;

  const handleOpenSend = () => {
    if (!userId) {
      setAuthMode("signin");
      setAuthOpen(true);
      return;
    }
    setPayFeedback(null);
    setPayOpen(true);
  };

  return (
    <WebShell
      title="Overview"
      subtitle="Privacy-first social payments & shared group pools"
      action={
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/groups" className="veil-btn veil-btn-secondary">
            Manage Groups
          </Link>
          <motion.button
            type="button"
            whileHover={{ y: -1, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="veil-btn veil-btn-primary"
            onClick={handleOpenSend}
          >
            Send Payment
          </motion.button>
        </div>
      }
    >
      {!sessionQuery.isLoading && !userId ? (
        <div
          className="veil-card"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
            borderColor: "var(--brand-crimson)",
            background: "var(--brand-crimson-tint)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <strong style={{ fontSize: 15 }}>Welcome to the VEIL Web Companion</strong>
            <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              Sign in or create an account to launch private groups, share WhatsApp split links, and
              manage requests.
            </span>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              style={{ minHeight: 38, padding: "0 14px", fontSize: 13 }}
              onClick={() => {
                setAuthMode("signin");
                setAuthOpen(true);
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className="veil-btn veil-btn-primary"
              style={{ minHeight: 38, padding: "0 14px", fontSize: 13 }}
              onClick={() => {
                setAuthMode("signup");
                setAuthOpen(true);
              }}
            >
              Create Account
            </button>
          </div>
        </div>
      ) : null}

      <section className="veil-card-hero" aria-label="Balance summary">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span className={`veil-badge ${isOperational ? "veil-badge-shielded" : "veil-badge-warning"}`}>
            {isOperational ? "Private Account" : "Preview Mode"}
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
            <EyeIcon hidden={hideBalances} />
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
            VEIL BALANCE
          </span>
          <div className="veil-display veil-num" style={{ fontSize: 42, fontWeight: 700 }}>
            {canAnimateBalance ? (
              <>
                <AnimatedNumber from={0} to={numericBalance} duration={0.9} />{" "}
                {balance?.tokenSymbol ?? "USDT"}
              </>
            ) : balance ? (
              formatMaskedAmount(balance.amountDecimal, balance.tokenSymbol, hideBalances)
            ) : (
              formatMaskedAmount("0.00", "USDT", hideBalances)
            )}
          </div>
          <p style={{ fontSize: 13, color: "var(--hero-muted)" }}>
            Your mobile hardware vault holds your spending keys; the web companion coordinates
            groups, invites, and split requests.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, paddingTop: 4 }}>
          <button type="button" className="veil-btn veil-btn-primary" onClick={handleOpenSend}>
            Send Payment
          </button>
          <Link href="/requests" className="veil-btn veil-btn-hero">
            New Split Request
          </Link>
          <Link
            href="/groups"
            className="veil-btn"
            style={{ background: "var(--hero-pill)", color: "var(--hero-fg)" }}
          >
            + Create Group
          </Link>
          <button
            type="button"
            className="veil-btn"
            style={{ background: "var(--hero-pill)", color: "var(--hero-fg)" }}
            onClick={() => setReceiveOpen(true)}
          >
            Vault Info
          </button>
        </div>
      </section>

      <div className="veil-grid-3" style={{ perspective: 1200 }}>
        <Motion3DCard>
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>Active Groups</p>
          {isLoading ? (
            <div className="veil-skeleton" style={{ height: 34, width: 64, marginTop: 4 }} />
          ) : (
            <p className="veil-display veil-num" style={{ fontSize: 30, fontWeight: 700, marginTop: 4 }}>
              <AnimatedNumber from={0} to={groups.length} duration={0.8} />
            </p>
          )}
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Shared pools joined</span>
        </Motion3DCard>

        <Motion3DCard>
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>Pending Split Requests</p>
          {isLoading ? (
            <div className="veil-skeleton" style={{ height: 34, width: 64, marginTop: 4 }} />
          ) : (
            <p className="veil-display veil-num" style={{ fontSize: 30, fontWeight: 700, marginTop: 4 }}>
              <AnimatedNumber from={0} to={requests.length} duration={0.8} />
            </p>
          )}
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Awaiting contribution</span>
        </Motion3DCard>

        <Motion3DCard>
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>Activity Entries</p>
          {isLoading ? (
            <div className="veil-skeleton" style={{ height: 34, width: 64, marginTop: 4 }} />
          ) : (
            <p className="veil-display veil-num" style={{ fontSize: 30, fontWeight: 700, marginTop: 4 }}>
              <AnimatedNumber from={0} to={history.length} duration={0.8} />
            </p>
          )}
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            {isOperational ? "Network synced" : "Preview ledger"}
          </span>
        </Motion3DCard>
      </div>

      <div className="veil-grid-2">
        <section className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>My Groups</h2>
            <Link href="/groups" style={{ fontSize: 13, color: "var(--brand-crimson)", fontWeight: 600 }}>
              View all
            </Link>
          </div>
          {isLoading ? (
            <div className="veil-skeleton" style={{ height: 96, width: "100%" }} />
          ) : groups.length === 0 ? (
            <div className="veil-empty-state">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <GroupsIcon size={18} />
                <strong style={{ fontSize: 15 }}>No private groups yet</strong>
              </div>
              <p style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Start a group pool for a trip, dinner, or gift and share a one-tap invite over
                WhatsApp.
              </p>
              <Link href="/groups" className="veil-btn veil-btn-primary" style={{ minHeight: 38, fontSize: 13 }}>
                + Create First Group
              </Link>
            </div>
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
                      Goal {group.contributionTarget} {group.token}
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
          {isLoading ? (
            <div className="veil-skeleton" style={{ height: 96, width: "100%" }} />
          ) : history.length === 0 ? (
            <div className="veil-empty-state">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <RequestsIcon size={18} />
                <strong style={{ fontSize: 15 }}>No activity recorded yet</strong>
              </div>
              <p style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Your private payments and group settlements will appear here once initiated.
              </p>
              <button
                type="button"
                className="veil-btn veil-btn-secondary"
                style={{ minHeight: 38, fontSize: 13 }}
                onClick={handleOpenSend}
              >
                Send Payment
              </button>
            </div>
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
                      {item.status === "local_simulated" ? "Preview" : item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <VeilDialog open={payOpen} title="Send Payment" onClose={() => setPayOpen(false)}>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          {paymentGateway.mode === "local_dev_simulation"
            ? "Preview mode is active; transfers saved here are local test records and not settled on-chain."
            : "Private peer-to-peer transfer powered by Anoma."}
        </p>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          Recipient VEIL ID
          <input
            className="veil-input veil-mono"
            placeholder="Paste recipient Base58 VEIL ID"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          />
        </label>
        <div className="veil-grid-2">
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
            Note
            <input
              className="veil-input"
              placeholder="Dinner, shared split..."
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </label>
        </div>
        {payFeedback ? (
          <p style={{ fontSize: 13, color: "var(--warning)" }}>{payFeedback}</p>
        ) : null}
        <button
          type="button"
          className="veil-btn veil-btn-primary"
          disabled={testPayMutation.isPending}
          onClick={() => testPayMutation.mutate()}
        >
          {testPayMutation.isPending
            ? "Processing..."
            : paymentGateway.mode === "local_dev_simulation"
              ? "Save Preview Payment"
              : "Send Shielded Payment"}
        </button>
      </VeilDialog>

      <VeilDialog open={receiveOpen} title="Hardware Vault & Companion Mode" onClose={() => setReceiveOpen(false)}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <ShieldIcon size={20} />
          <strong style={{ fontSize: 15 }}>Keys stay inside your mobile SecureStore</strong>
        </div>
        <p style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
          For security, browser sessions never store spending keys or nullifiers. Use the VEIL iOS or
          Android app to copy your personal Base58 Pay Address and sign on-chain proofs.
        </p>
        {userId ? (
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 14,
              background: "var(--bg-canvas)",
              border: "1px solid var(--border-subtle)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div style={{ overflow: "hidden" }}>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>ACCOUNT SESSION ID</div>
              <div className="veil-mono" style={{ fontSize: 12, textOverflow: "ellipsis", overflow: "hidden" }}>
                {userId}
              </div>
            </div>
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
              onClick={() => {
                if (typeof navigator !== "undefined" && navigator.clipboard) {
                  void navigator.clipboard.writeText(userId);
                  setCopiedId(true);
                  setTimeout(() => setCopiedId(false), 1800);
                }
              }}
            >
              <CopyIcon size={13} />
              <span>{copiedId ? "Copied" : "Copy"}</span>
            </button>
          </div>
        ) : null}
      </VeilDialog>

      <WebAuthDialog open={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
    </WebShell>
  );
}
