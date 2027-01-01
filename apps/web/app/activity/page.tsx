"use client";

import { useQuery } from "@tanstack/react-query";
import type { PaymentHistoryEntry } from "@veil/payments";
import { formatMaskedAmount } from "@veil/shared";
import Link from "next/link";
import { useState } from "react";
import { ActivityIcon } from "../../components/DashboardIcons";
import { VeilDialog } from "../../components/VeilDialog";
import { useWebApp } from "../../components/WebAppProvider";
import { WebShell } from "../../components/WebShell";

export default function WebActivityPage() {
  const { paymentGateway, hideBalances } = useWebApp();
  const [filter, setFilter] = useState<"all" | "local_simulated" | "confirmed" | "failed">("all");
  const [selected, setSelected] = useState<PaymentHistoryEntry | null>(null);

  const historyQuery = useQuery({
    queryKey: ["web-activity"],
    queryFn: () => paymentGateway.getPaymentHistory(),
  });

  const entries = (historyQuery.data ?? []).filter((e) =>
    filter === "all" ? true : e.status === filter,
  );

  return (
    <WebShell
      title="Private Activity"
      subtitle="Zero-leak activity log distinguishing local previews from authoritative chain state"
    >
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {(
          [
            { key: "all", label: "All" },
            { key: "local_simulated", label: "Preview" },
            { key: "confirmed", label: "Confirmed" },
            { key: "failed", label: "Failed" },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            className={`veil-btn ${filter === item.key ? "veil-btn-primary" : "veil-btn-secondary"}`}
            style={{ minHeight: 36, padding: "0 14px", fontSize: 13 }}
            onClick={() => setFilter(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {historyQuery.isLoading ? (
        <div className="veil-skeleton" style={{ height: 140 }} />
      ) : entries.length === 0 ? (
        <div className="veil-empty-state">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ActivityIcon size={18} />
            <strong style={{ fontSize: 16 }}>No activity entries yet</strong>
          </div>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
            Payments and group settlements recorded from your Overview tab appear here with full
            status verification.
          </p>
          <Link href="/app" className="veil-btn veil-btn-secondary" style={{ minHeight: 38, fontSize: 13 }}>
            Go to Overview
          </Link>
        </div>
      ) : (
        <div className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {entries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelected(entry)}
              style={{
                textAlign: "left",
                padding: "14px 16px",
                borderRadius: 14,
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                cursor: "pointer",
                color: "var(--text-primary)",
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{entry.title}</div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {entry.subtitle} • {new Date(entry.createdAt).toLocaleString()}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="veil-mono" style={{ fontWeight: 700 }}>
                  {formatMaskedAmount(entry.amountDecimal, entry.tokenSymbol, hideBalances)}
                </div>
                <span className={`veil-badge ${entry.isAuthoritativeOnChain ? "veil-badge-shielded" : "veil-badge-warning"}`}>
                  {entry.status === "local_simulated" ? "Preview" : entry.status}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <VeilDialog
        open={selected !== null}
        title="Transaction Details"
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-secondary)" }}>Title</span>
              <strong>{selected.title}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-secondary)" }}>Amount</span>
              <span className="veil-mono">
                {selected.amountDecimal} {selected.tokenSymbol}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-secondary)" }}>Authoritative On-Chain</span>
              <strong>{selected.isAuthoritativeOnChain ? "Yes" : "No (Preview Only)"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <span style={{ color: "var(--text-secondary)" }}>Reference ID</span>
              <span className="veil-mono" style={{ fontSize: 12, wordBreak: "break-all" }}>
                {selected.id}
              </span>
            </div>
          </div>
        ) : null}
      </VeilDialog>
    </WebShell>
  );
}
