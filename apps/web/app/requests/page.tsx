"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { buildWhatsAppContributionShareUrl } from "@veil/shared";
import { useState } from "react";
import { CopyIcon, RequestsIcon } from "../../components/DashboardIcons";
import { Motion3DCard } from "../../components/Motion3DCard";
import { VeilDialog } from "../../components/VeilDialog";
import { useWebApp } from "../../components/WebAppProvider";
import { WebAuthDialog } from "../../components/WebAuthDialog";
import { WebShell } from "../../components/WebShell";

export default function WebRequestsPage() {
  const queryClient = useQueryClient();
  const { dataStore } = useWebApp();

  const [tab, setTab] = useState<"open" | "completed" | "all">("open");
  const [modalOpen, setModalOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [groupId, setGroupId] = useState("");
  const [amount, setAmount] = useState("");
  const [token, setToken] = useState("USDT");
  const [error, setError] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["web-session"],
    queryFn: () => dataStore.auth.getSession(),
  });
  const userId = sessionQuery.data?.userId;

  const dataQuery = useQuery({
    queryKey: ["web-requests", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) return { groups: [], requests: [] };
      const groups = await dataStore.groups.listGroups(userId);
      const lists = await Promise.all(groups.map((g) => dataStore.requests.listForGroup(g.id)));
      return { groups, requests: lists.flat() };
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Sign in first.");
      const picked = groupId || dataQuery.data?.groups[0]?.id;
      if (!picked) throw new Error("Create a group first.");
      if (!Number(amount) || Number(amount) <= 0) throw new Error("Enter a positive amount.");
      return dataStore.requests.createRequest({
        groupId: picked,
        createdBy: userId,
        amount: amount.trim(),
        token: token.trim().toUpperCase() || "USDT",
        dueAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["web-requests"] });
      await queryClient.invalidateQueries({ queryKey: ["web-dashboard"] });
      setAmount("");
      setError(null);
      setModalOpen(false);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Unable to create request.");
    },
  });

  const groups = dataQuery.data?.groups ?? [];
  const groupNames = new Map(groups.map((g) => [g.id, g.name]));
  const requests = (dataQuery.data?.requests ?? []).filter((r) =>
    tab === "open" ? r.status === "open" : tab === "completed" ? r.status !== "open" : true,
  );

  const deepLinkFor = (req: (typeof requests)[number]) =>
    `veil://contribute?groupId=${encodeURIComponent(req.groupId)}&requestId=${encodeURIComponent(req.id)}`;

  const shareRequest = (req: (typeof requests)[number]) => {
    const url = buildWhatsAppContributionShareUrl({
      groupName: groupNames.get(req.groupId) ?? "VEIL Group",
      amount: req.amount,
      tokenSymbol: req.token,
      deepLinkUrl: deepLinkFor(req),
      dueAtIso: req.dueAt ?? undefined,
    });
    if (typeof window !== "undefined") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const handleOpenNew = () => {
    if (!userId) {
      setAuthOpen(true);
      return;
    }
    setError(null);
    setModalOpen(true);
  };

  return (
    <WebShell
      title="Payment Requests"
      subtitle="Coordinate bill splits and share direct payment links"
      action={
        <button type="button" className="veil-btn veil-btn-primary" onClick={handleOpenNew}>
          + Create Request
        </button>
      }
    >
      <div style={{ display: "flex", gap: 8 }}>
        {(["open", "completed", "all"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={`veil-btn ${tab === item ? "veil-btn-primary" : "veil-btn-secondary"}`}
            style={{ minHeight: 36, padding: "0 14px", fontSize: 13 }}
            onClick={() => setTab(item)}
          >
            {item === "open" ? "Open" : item === "completed" ? "Completed" : "All"}
          </button>
        ))}
      </div>

      {!sessionQuery.isLoading && !userId ? (
        <div className="veil-empty-state">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <RequestsIcon size={18} />
            <strong style={{ fontSize: 16 }}>Sign in to manage split requests</strong>
          </div>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
            Authenticate your session to create payment requests and send WhatsApp contribution
            reminders.
          </p>
          <button type="button" className="veil-btn veil-btn-primary" onClick={() => setAuthOpen(true)}>
            Sign In / Create Account
          </button>
        </div>
      ) : dataQuery.isLoading ? (
        <div className="veil-grid-2">
          <div className="veil-skeleton" style={{ height: 150 }} />
          <div className="veil-skeleton" style={{ height: 150 }} />
        </div>
      ) : requests.length === 0 ? (
        <div className="veil-empty-state">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <RequestsIcon size={18} />
            <strong style={{ fontSize: 16 }}>No {tab === "all" ? "" : `${tab} `}requests yet</strong>
          </div>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
            Create a contribution request inside a private group and share a direct payment link.
          </p>
          <button type="button" className="veil-btn veil-btn-primary" onClick={handleOpenNew}>
            + Create First Request
          </button>
        </div>
      ) : (
        <div className="veil-grid-2" style={{ perspective: 1200 }}>
          {requests.map((req) => (
            <Motion3DCard key={req.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 700 }}>
                    {groupNames.get(req.groupId) ?? "Private Group"}
                  </h2>
                  <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    {req.dueAt ? `Due ${new Date(req.dueAt).toLocaleDateString()}` : "Flexible"}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="veil-mono" style={{ fontWeight: 700 }}>
                    {req.amount} {req.token}
                  </div>
                  <span className="veil-badge veil-badge-warning">{req.status}</span>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 4 }}>
                <button
                  type="button"
                  className="veil-btn veil-btn-secondary"
                  style={{ flex: 1, minHeight: 38, fontSize: 13 }}
                  onClick={() => {
                    if (typeof navigator !== "undefined" && navigator.clipboard) {
                      void navigator.clipboard.writeText(deepLinkFor(req));
                      setCopiedId(req.id);
                      setTimeout(() => setCopiedId(null), 1800);
                    }
                  }}
                >
                  <CopyIcon />
                  <span>{copiedId === req.id ? "Copied ✓" : "Copy Link"}</span>
                </button>
                <button
                  type="button"
                  className="veil-btn veil-btn-primary"
                  style={{ flex: 1, minHeight: 38, fontSize: 13 }}
                  onClick={() => shareRequest(req)}
                >
                  Share WhatsApp
                </button>
              </div>
            </Motion3DCard>
          ))}
        </div>
      )}

      <VeilDialog
        open={modalOpen}
        title="New Contribution Request"
        onClose={() => setModalOpen(false)}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          Group
          <select
            className="veil-input"
            value={groupId || groups[0]?.id || ""}
            onChange={(e) => setGroupId(e.target.value)}
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <div className="veil-grid-2">
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
            Amount
            <input
              className="veil-input veil-mono"
              placeholder="25.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
            Token
            <input
              className="veil-input veil-mono"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </label>
        </div>
        {error ? <p style={{ fontSize: 13, color: "var(--danger)" }}>{error}</p> : null}
        <button
          type="button"
          className="veil-btn veil-btn-primary"
          disabled={createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          {createMutation.isPending ? "Publishing..." : "Publish Request"}
        </button>
      </VeilDialog>

      <WebAuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </WebShell>
  );
}
