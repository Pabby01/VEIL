"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { buildWhatsAppContributionShareUrl } from "@veil/shared";
import { useState } from "react";
import { VeilDialog } from "../../components/VeilDialog";
import { useWebApp } from "../../components/WebAppProvider";
import { WebShell } from "../../components/WebShell";

export default function WebRequestsPage() {
  const queryClient = useQueryClient();
  const { dataStore } = useWebApp();

  const [tab, setTab] = useState<"open" | "completed" | "all">("open");
  const [modalOpen, setModalOpen] = useState(false);
  const [groupId, setGroupId] = useState("");
  const [amount, setAmount] = useState("");
  const [token, setToken] = useState("USDT");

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
      if (!userId) throw new Error("Sign in via Settings first.");
      const picked = groupId || dataQuery.data?.groups[0]?.id;
      if (!picked) throw new Error("Create a group first.");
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
      setModalOpen(false);
    },
  });

  const groups = dataQuery.data?.groups ?? [];
  const groupNames = new Map(groups.map((g) => [g.id, g.name]));
  const requests = (dataQuery.data?.requests ?? []).filter((r) =>
    tab === "open" ? r.status === "open" : tab === "completed" ? r.status !== "open" : true,
  );

  const shareRequest = (req: (typeof requests)[number]) => {
    const deepLinkUrl = `veil://contribute?groupId=${encodeURIComponent(req.groupId)}&requestId=${encodeURIComponent(req.id)}`;
    const url = buildWhatsAppContributionShareUrl({
      groupName: groupNames.get(req.groupId) ?? "VEIL Group",
      amount: req.amount,
      tokenSymbol: req.token,
      deepLinkUrl,
      dueAtIso: req.dueAt ?? undefined,
    });
    if (typeof window !== "undefined") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <WebShell
      title="Payment Requests"
      subtitle="Coordinate bill splits and share direct payment links"
      action={
        <button
          type="button"
          className="veil-btn veil-btn-primary"
          onClick={() => setModalOpen(true)}
        >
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

      <div className="veil-grid-2">
        {requests.map((req) => (
          <article
            key={req.id}
            className="veil-card"
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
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
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              onClick={() => shareRequest(req)}
            >
              Share to WhatsApp
            </button>
          </article>
        ))}
      </div>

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
        <button
          type="button"
          className="veil-btn veil-btn-primary"
          disabled={createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          Publish Request
        </button>
      </VeilDialog>
    </WebShell>
  );
}
