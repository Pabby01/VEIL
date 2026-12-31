"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buildInvitationUrl,
  buildWhatsAppInviteShareUrl,
  generateInviteToken,
  hashInvitationToken,
} from "@veil/shared";
import Link from "next/link";
import { useState } from "react";
import { VeilDialog } from "../../components/VeilDialog";
import { useWebApp } from "../../components/WebAppProvider";
import { WebShell } from "../../components/WebShell";

export default function WebGroupsPage() {
  const queryClient = useQueryClient();
  const { dataStore } = useWebApp();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState("");
  const [token, setToken] = useState("USDT");
  const [error, setError] = useState<string | null>(null);
  const [invitePreview, setInvitePreview] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["web-session"],
    queryFn: () => dataStore.auth.getSession(),
  });
  const userId = sessionQuery.data?.userId;

  const groupsQuery = useQuery({
    queryKey: ["web-groups", userId],
    enabled: Boolean(userId),
    queryFn: () => (userId ? dataStore.groups.listGroups(userId) : Promise.resolve([])),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Sign in via Settings to create a group.");
      if (!name.trim()) throw new Error("Group name is required.");
      if (!Number(target) || Number(target) <= 0) {
        throw new Error("Target must be positive.");
      }
      const group = await dataStore.groups.createGroup({
        creatorId: userId,
        name: name.trim(),
        description: description.trim() || null,
        contributionTarget: target.trim(),
        token: token.trim().toUpperCase() || "USDT",
        network: "bsc-testnet",
      });
      await dataStore.members.addMember({
        groupId: group.id,
        userId,
        role: "admin",
      });
      return group;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["web-groups"] });
      await queryClient.invalidateQueries({ queryKey: ["web-dashboard"] });
      setCreateOpen(false);
      setName("");
      setDescription("");
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Failed to create group.");
    },
  });

  const handleGenerateWhatsAppInvite = async (groupId: string, groupName: string) => {
    if (!userId) return;
    const rawToken = generateInviteToken("veil_grp");
    const tokenHash = hashInvitationToken(rawToken);
    await dataStore.invitations.createInvitation({
      groupId,
      createdBy: userId,
      tokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
    const baseUrl =
      typeof window !== "undefined" ? window.location.origin : "https://veil.example.com";
    const inviteUrl = buildInvitationUrl({ webBaseUrl: baseUrl, token: rawToken });
    const whatsappUrl = buildWhatsAppInviteShareUrl({ groupName, inviteUrl });
    setInvitePreview(inviteUrl);
    if (typeof window !== "undefined") {
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }
  };

  const groups = groupsQuery.data ?? [];

  return (
    <WebShell
      title="Private Groups"
      subtitle="Shared payment pools with hidden individual contributions"
      action={
        <button
          type="button"
          className="veil-btn veil-btn-primary"
          onClick={() => setCreateOpen(true)}
        >
          + Create Group
        </button>
      }
    >
      {invitePreview ? (
        <div className="veil-card" style={{ borderColor: "var(--shielded)" }}>
          <div style={{ fontWeight: 600, color: "var(--shielded)" }}>
            WhatsApp Invitation Link Created
          </div>
          <p className="veil-mono" style={{ fontSize: 12, marginTop: 6, wordBreak: "break-all" }}>
            {invitePreview}
          </p>
        </div>
      ) : null}

      <div className="veil-grid-2">
        {groups.map((group) => (
          <article
            key={group.id}
            className="veil-card"
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700 }}>{group.name}</h2>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>
                  {group.description ?? "Private Anoma split pool"}
                </p>
              </div>
              <span className="veil-badge veil-badge-neutral">{group.status}</span>
            </div>

            <div className="veil-mono" style={{ fontSize: 15, fontWeight: 600 }}>
              Target: {group.contributionTarget} {group.token} ({group.network})
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: "auto" }}>
              <Link
                href={`/groups/${encodeURIComponent(group.id)}`}
                className="veil-btn veil-btn-primary"
                style={{ flex: 1 }}
              >
                Open Pool
              </Link>
              <button
                type="button"
                className="veil-btn veil-btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  void handleGenerateWhatsAppInvite(group.id, group.name);
                }}
              >
                Share WhatsApp
              </button>
            </div>
          </article>
        ))}
      </div>

      <VeilDialog
        open={createOpen}
        title="Create Private Group"
        onClose={() => setCreateOpen(false)}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          Group Name
          <input
            className="veil-input"
            placeholder="Lisbon Villa Split"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          Purpose
          <input
            className="veil-input"
            placeholder="Shared dinner & stays"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <div className="veil-grid-2">
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
            Target Amount
            <input
              className="veil-input veil-mono"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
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
          {createMutation.isPending ? "Creating..." : "Create Private Group"}
        </button>
      </VeilDialog>
    </WebShell>
  );
}
