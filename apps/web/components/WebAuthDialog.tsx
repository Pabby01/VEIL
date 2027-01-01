"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { VeilDialog } from "./VeilDialog";
import { useWebApp } from "./WebAppProvider";

export function WebAuthDialog({
  open,
  onClose,
  initialMode = "signin",
}: {
  open: boolean;
  onClose: () => void;
  initialMode?: "signin" | "signup";
}) {
  const queryClient = useQueryClient();
  const { dataStore } = useWebApp();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }
    setPending(true);
    try {
      if (mode === "signin") {
        await dataStore.auth.signInWithEmail(email.trim(), password);
      } else {
        const cleanUser =
          username.trim() || email.trim().split("@")[0]?.replace(/[^a-zA-Z0-9_]/g, "") || "member";
        await dataStore.auth.signUpWithEmail({
          email: email.trim(),
          password,
          username: cleanUser,
          displayName: displayName.trim() || cleanUser,
        });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["web-session"] }),
        queryClient.invalidateQueries({ queryKey: ["web-dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["web-groups"] }),
        queryClient.invalidateQueries({ queryKey: ["web-requests"] }),
        queryClient.invalidateQueries({ queryKey: ["web-group-detail"] }),
      ]);
      setPassword("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setPending(false);
    }
  };

  return (
    <VeilDialog
      open={open}
      title={mode === "signin" ? "Sign in to VEIL" : "Create VEIL account"}
      onClose={onClose}
    >
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          className={`veil-btn ${mode === "signin" ? "veil-btn-primary" : "veil-btn-secondary"}`}
          style={{ flex: 1, minHeight: 38, fontSize: 13 }}
          onClick={() => {
            setMode("signin");
            setError(null);
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          className={`veil-btn ${mode === "signup" ? "veil-btn-primary" : "veil-btn-secondary"}`}
          style={{ flex: 1, minHeight: 38, fontSize: 13 }}
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
        >
          Create Account
        </button>
      </div>

      <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
        {dataStore.mode === "supabase_rls"
          ? "Authenticate your VEIL account to sync private groups and requests."
          : "Local preview session — account state lives only in memory on this device."}
      </p>

      {mode === "signup" ? (
        <div className="veil-grid-2">
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
            Display Name
            <input
              className="veil-input"
              placeholder="Alex Rivera"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
            Username
            <input
              className="veil-input"
              placeholder="alex"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
        </div>
      ) : null}

      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
        Email
        <input
          type="email"
          className="veil-input"
          placeholder="you@domain.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>

      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
        Password
        <input
          type="password"
          className="veil-input"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>

      {error ? <p style={{ fontSize: 13, color: "var(--danger)" }}>{error}</p> : null}

      <button
        type="button"
        className="veil-btn veil-btn-primary"
        disabled={pending}
        onClick={() => {
          void handleSubmit();
        }}
      >
        {pending
          ? "Connecting..."
          : mode === "signin"
            ? "Sign In"
            : "Create Account"}
      </button>
    </VeilDialog>
  );
}
