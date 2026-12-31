"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useWebApp } from "../../components/WebAppProvider";
import { WebShell } from "../../components/WebShell";

export default function WebSettingsPage() {
  const queryClient = useQueryClient();
  const { dataStore, themeMode, toggleTheme, hideBalances, toggleHideBalances } = useWebApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["web-session"],
    queryFn: async () => {
      const session = await dataStore.auth.getSession();
      const profile = session ? await dataStore.profiles.getProfile(session.userId) : null;
      return { session, profile };
    },
  });

  const handleSignIn = async () => {
    setAuthNotice(null);
    try {
      await dataStore.auth.signInWithEmail(email.trim(), password);
      await queryClient.invalidateQueries({ queryKey: ["web-session"] });
      setAuthNotice("Signed in.");
    } catch (err) {
      setAuthNotice(err instanceof Error ? err.message : "Sign-in failed.");
    }
  };

  const handleSignOut = async () => {
    await dataStore.auth.signOut();
    await queryClient.invalidateQueries({ queryKey: ["web-session"] });
    setAuthNotice("Signed out.");
  };

  return (
    <WebShell
      title="Account & Settings"
      subtitle="Appearance, balance privacy & Supabase companion auth"
    >
      <div className="veil-grid-2">
        <section className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Session</h2>
          {sessionQuery.data?.session ? (
            <>
              <p style={{ fontSize: 14 }}>
                Signed in as{" "}
                <strong>
                  {sessionQuery.data.profile?.displayName ?? sessionQuery.data.session.email}
                </strong>
              </p>
              <button
                type="button"
                className="veil-btn veil-btn-secondary"
                onClick={() => {
                  void handleSignOut();
                }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
                Email
                <input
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="veil-btn veil-btn-primary"
                onClick={() => {
                  void handleSignIn();
                }}
              >
                Sign In
              </button>
            </>
          )}
          {authNotice ? (
            <p style={{ fontSize: 13, color: "var(--warning)" }}>{authNotice}</p>
          ) : null}
        </section>

        <section className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Preferences</h2>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 600 }}>Dark Mode</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {themeMode === "dark" ? "On" : "Off"}
              </div>
            </div>
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              onClick={toggleTheme}
              aria-label={themeMode === "dark" ? "Turn off dark mode" : "Turn on dark mode"}
            >
              <span aria-hidden="true">{themeMode === "dark" ? "☾" : "☀"}</span>
            </button>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 600 }}>Hide Balance</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {hideBalances ? "Hidden" : "Visible"}
              </div>
            </div>
            <button
              type="button"
              className="veil-btn veil-btn-secondary"
              onClick={toggleHideBalances}
            >
              {hideBalances ? "Show" : "Hide"}
            </button>
          </div>
          <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.5 }}>
            Security note: Anoma spending keys, nullifier keys, and encrypted resource notes remain
            strictly inside native Keychain / Keystore on the VEIL mobile app. Browser sessions
            never extract or cache keyring secrets.
          </p>
        </section>
      </div>
    </WebShell>
  );
}
