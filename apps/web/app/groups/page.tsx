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
import { CopyIcon, GroupsIcon } from "../../components/DashboardIcons";
import { Motion3DCard } from "../../components/Motion3DCard";
import { VeilDialog } from "../../components/VeilDialog";
import { useWebApp } from "../../components/WebAppProvider";
import { WebAuthDialog } from "../../components/WebAuthDialog";
import { WebShell } from "../../components/WebShell";

export default function WebGroupsPage() {
  const queryClient = useQueryClient();
  const { dataStore } = useWebApp();

  const [createOpen, setCreateOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [inviteModal, setInviteModal] = useState<{
    groupName: string;
    inviteUrl: string;
    whatsappUrl: string;
  } | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState("");
  const [token, setToken] = useState("USDT");
  const [error, setError] = useState<string | null>(null);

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
      if (!userId) throw new Error("Sign in to create a group.");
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
      setTarget("");
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Failed to create group.");
    },
  });

  const handleOpenCreate = () => {
    if (!userId) {
      setAuthOpen(true);
      return;
    }
    setError(null);
    setCreateOpen(true);
  };

  const handlePrepareInvite = async (groupId: string, groupName: string) => {
    if (!userId) {
      setAuthOpen(true);
      return;
    }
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
    setCopiedInvite(false);
    setInviteModal({ groupName, inviteUrl, whatsappUrl });
  };

  const groups = groupsQuery.data ?? [];

  return (
    <WebShell
      title="Private Groups"
      subtitle="Shared payment pools with hidden individual contributions"
      action={
        <button type="button" className="veil-btn veil-btn-primary" onClick={handleOpenCreate}>
          + Create Group
        </button>
      }
    >
      {!sessionQuery.isLoading && !userId ? (
        <div className="veil-empty-state">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <GroupsIcon size={18} />
            <strong style={{ fontSize: 16 }}>Sign in to create or view private groups</strong>
          </div>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", maxWidth: 520, lineHeight: 1.55 }}>
            Your group memberships stay synced privately without exposing your wallet balance to other
            group participants.
          </p>
          <button type="button" className="veil-btn veil-btn-primary" onClick={() => setAuthOpen(true)}>
            Sign In / Create Account
          </button>
        </div>
      ) : groupsQuery.isLoading ? (
        <div className="veil-grid-2">
          <div className="veil-skeleton" style={{ height: 170 }} />
          <div className="veil-skeleton" style={{ height: 170 }} />
        </div>
      ) : groups.length === 0 ? (
        <div className="veil-empty-state">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <GroupsIcon size={18} />
            <strong style={{ fontSize: 16 }}>No private groups created yet</strong>
          </div>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", maxWidth: 520, lineHeight: 1.55 }}>
            Create a pool for trips, dinners, or shared bills and invite friends directly through
            WhatsApp.
          </p>
          <button type="button" className="veil-btn veil-btn-primary" onClick={handleOpenCreate}>
            + Create First Group
          </button>
        </div>
      ) : (
        <div className="veil-grid-2" style={{ perspective: 1200 }}>
          {groups.map((group) => (
            <Motion3DCard key={group.id}>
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

              <div style={{ display: "flex", gap: 10, marginTop: "auto", paddingTop: 4 }}>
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
                    void handlePrepareInvite(group.id, group.name);
                  }}
                >
                  Share Invite
                </button>
              </div>
            </Motion3DCard>
          ))}
        </div>
      )}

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
              placeholder="250.00"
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

      <VeilDialog
        open={inviteModal !== null}
        title={inviteModal ? `Invite to ${inviteModal.groupName}` : "Share Invite"}
        onClose={() => setInviteModal(null)}
      >
        {inviteModal ? (
          <>
            <p style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Share this single-group invite link. Personal balances and unrelated transactions remain
              hidden from members.
            </p>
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
