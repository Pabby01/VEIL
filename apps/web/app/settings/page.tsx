"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { EyeIcon, ShieldIcon, SunMoonIcon } from "../../components/DashboardIcons";
import { Motion3DCard } from "../../components/Motion3DCard";
import { useWebApp } from "../../components/WebAppProvider";
import { WebShell } from "../../components/WebShell";

export default function WebSettingsPage() {
  const queryClient = useQueryClient();
  const { dataStore, themeMode, toggleTheme, hideBalances, toggleHideBalances } = useWebApp();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const sessionQuery = useQuery({
    queryKey: ["web-session"],
    queryFn: async () => {
      const session = await dataStore.auth.getSession();
      const profile = session ? await dataStore.profiles.getProfile(session.userId) : null;
      return { session, profile };
    },
  });

  const handleAuth = async () => {
    setAuthNotice(null);
    if (!email.trim() || !password) {
      setAuthNotice("Email and password are required.");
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
      ]);
      setPassword("");
      setAuthNotice(mode === "signin" ? "Signed in." : "Account created.");
    } catch (err) {
      setAuthNotice(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setPending(false);
    }
  };

  const handleSignOut = async () => {
    await dataStore.auth.signOut();
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["web-session"] }),
      queryClient.invalidateQueries({ queryKey: ["web-dashboard"] }),
    ]);
    setAuthNotice("Signed out.");
  };

  return (
    <WebShell
      title="Account & Settings"
      subtitle="Appearance, balance privacy & companion session"
    >
      <div className="veil-grid-2" style={{ perspective: 1200 }}>
        <Motion3DCard>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Session</h2>
          {sessionQuery.data?.session ? (
            <>
              <p style={{ fontSize: 14 }}>
                Signed in as{" "}
                <strong>
                  {sessionQuery.data.profile?.displayName ?? sessionQuery.data.session.email}
                </strong>{" "}
                <span style={{ color: "var(--text-secondary)" }}>
                  ({sessionQuery.data.session.email})
                </span>
              </p>
              <button
                type="button"
                className="veil-btn veil-btn-secondary"
                style={{ alignSelf: "flex-start" }}
                onClick={() => {
                  void handleSignOut();
                }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className={`veil-btn ${mode === "signin" ? "veil-btn-primary" : "veil-btn-secondary"}`}
                  style={{ flex: 1, minHeight: 36, fontSize: 13 }}
                  onClick={() => {
                    setMode("signin");
                    setAuthNotice(null);
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`veil-btn ${mode === "signup" ? "veil-btn-primary" : "veil-btn-secondary"}`}
                  style={{ flex: 1, minHeight: 36, fontSize: 13 }}
                  onClick={() => {
                    setMode("signup");
                    setAuthNotice(null);
                  }}
                >
                  Create Account
                </button>
              </div>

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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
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
              <button
                type="button"
                className="veil-btn veil-btn-primary"
                disabled={pending}
                onClick={() => {
                  void handleAuth();
                }}
              >
                {pending
                  ? "Connecting..."
                  : mode === "signin"
                    ? "Sign In"
                    : "Create Account"}
              </button>
            </>
          )}
          {authNotice ? (
            <p style={{ fontSize: 13, color: "var(--warning)" }}>{authNotice}</p>
          ) : null}
        </Motion3DCard>

        <Motion3DCard>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Preferences & Security</h2>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 600 }}>Appearance</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {themeMode === "dark" ? "Dark Mode" : "Light Mode"}
              </div>
            </div>
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              style={{ minHeight: 38, width: 44, padding: 0 }}
              onClick={toggleTheme}
              aria-label={themeMode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              <SunMoonIcon mode={themeMode} size={16} />
            </button>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 600 }}>Mask Balance</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {hideBalances ? "Hidden by default" : "Visible"}
              </div>
            </div>
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              style={{ minHeight: 38, width: 44, padding: 0 }}
              onClick={toggleHideBalances}
              aria-label={hideBalances ? "Show balances" : "Hide balances"}
            >
              <EyeIcon hidden={hideBalances} size={16} />
            </button>
          </div>
          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
              padding: "12px 14px",
              borderRadius: 14,
              background: "var(--bg-surface)",
              border: "1px solid var(--border-subtle)",
              marginTop: "auto",
            }}
          >
            <ShieldIcon size={18} />
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", lineHeight: 1.5 }}>
              Anoma spending keys, nullifiers, and encrypted resource notes remain strictly inside
              native Keychain / Keystore on the VEIL mobile app. Browser sessions never store
              keyring secrets.
            </p>
          </div>
        </Motion3DCard>
      </div>
    </WebShell>
  );
}
