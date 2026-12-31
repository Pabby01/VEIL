"use client";

import { buildVeilNativeInviteUrl, hashInvitationToken } from "@veil/shared";
import { veilBrand } from "@veil/ui";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useWebApp } from "../../../components/WebAppProvider";

export default function InviteLandingPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { dataStore } = useWebApp();

  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinedGroupId, setJoinedGroupId] = useState<string | null>(null);

  const tokenCheck = useMemo(() => {
    try {
      const tokenHash = hashInvitationToken(token);
      const nativeUrl = buildVeilNativeInviteUrl("veil", token);
      return { valid: true as const, tokenHash, nativeUrl };
    } catch (err) {
      return {
        valid: false as const,
        reason: err instanceof Error ? err.message : "Invalid invitation token.",
      };
    }
  }, [token]);

  const handleAcceptOnWeb = async () => {
    if (!tokenCheck.valid) return;
    setJoining(true);
    setError(null);
    try {
      const res = await dataStore.invitations.redeemInvitation(token);
      setJoinedGroupId(res.groupId);
      router.push(`/groups/${encodeURIComponent(res.groupId)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to redeem invitation.");
    } finally {
      setJoining(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        className="veil-card"
        style={{
          maxWidth: 520,
          width: "100%",
          padding: 32,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 2,
            }}
          >
            {veilBrand.name}
          </span>
          <span className="veil-badge veil-badge-shielded">Shielded Invite</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.15 }}>
            {tokenCheck.valid ? "You are invited to a private group" : "Invalid invitation link"}
          </h1>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
            {veilBrand.tagline} Group membership reveals participation status only — personal
            balances and peer contribution amounts stay shielded on Anoma.
          </p>
        </div>

        {tokenCheck.valid ? (
          <>
            <div
              style={{
                padding: 14,
                borderRadius: 14,
                background: "var(--bg-canvas)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>
                VERIFIED INVITATION TOKEN HASH
              </div>
              <div
                className="veil-mono"
                style={{ fontSize: 12, marginTop: 4, wordBreak: "break-all" }}
              >
                {tokenCheck.tokenHash.slice(0, 28)}…
              </div>
            </div>

            {error ? <p style={{ fontSize: 13, color: "var(--danger)" }}>{error}</p> : null}
            {joinedGroupId ? (
              <p style={{ fontSize: 13, color: "var(--shielded)" }}>
                Joined group {joinedGroupId}. Redirecting…
              </p>
            ) : null}

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <a href={tokenCheck.nativeUrl} className="veil-btn veil-btn-primary">
                Open in VEIL Mobile App
              </a>
              <button
                type="button"
                className="veil-btn veil-btn-secondary"
                disabled={joining}
                onClick={() => {
                  void handleAcceptOnWeb();
                }}
              >
                {joining ? "Redeeming..." : "Accept & View Group on Web"}
              </button>
              <Link
                href="/app"
                style={{
                  textAlign: "center",
                  fontSize: 13,
                  color: "var(--text-secondary)",
                  marginTop: 6,
                }}
              >
                Open VEIL Web App
              </Link>
              <Link
                href="/"
                style={{
                  textAlign: "center",
                  fontSize: 12,
                  color: "var(--text-muted)",
                }}
              >
                Learn more about VEIL
              </Link>
            </div>
          </>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontSize: 14, color: "var(--danger)" }}>{tokenCheck.reason}</p>
            <Link href="/" className="veil-btn veil-btn-secondary">
              Return to VEIL Overview
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
