"use client";

import { useQuery } from "@tanstack/react-query";
import { veilBrand } from "@veil/ui";
import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ActivityIcon,
  GroupsIcon,
  OverviewIcon,
  RequestsIcon,
  SettingsIcon,
  SunMoonIcon,
} from "./DashboardIcons";
import { useWebApp } from "./WebAppProvider";
import { WebAuthDialog } from "./WebAuthDialog";

const NAV_ITEMS = [
  { href: "/app", label: "Overview", Icon: OverviewIcon },
  { href: "/groups", label: "Groups", Icon: GroupsIcon },
  { href: "/requests", label: "Requests", Icon: RequestsIcon },
  { href: "/activity", label: "Activity", Icon: ActivityIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
] as const;

export function WebShell({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { dataStore, paymentGateway, themeMode, toggleTheme } = useWebApp();
  const [authOpen, setAuthOpen] = useState(false);

  const sessionQuery = useQuery({
    queryKey: ["web-session"],
    queryFn: async () => {
      const session = await dataStore.auth.getSession();
      const profile = session ? await dataStore.profiles.getProfile(session.userId) : null;
      return { session, profile };
    },
  });

  const session = sessionQuery.data?.session;
  const profile = sessionQuery.data?.profile;
  const displayName = profile?.displayName ?? session?.email?.split("@")[0] ?? "Guest";

  const isActive = (href: string) =>
    href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="veil-shell">
      <aside className="veil-rail" aria-label="Primary navigation">
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <Link href="/" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: "var(--brand-crimson)",
                  color: "#fff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: 14,
                }}
              >
                V
              </span>
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: 20,
                  letterSpacing: "0.08em",
                }}
              >
                {veilBrand.name}
              </span>
              <span className="veil-badge veil-badge-shielded" style={{ fontSize: 11 }}>
                Shielded
              </span>
            </div>
            <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
              {veilBrand.subTagline}
            </span>
          </Link>

          <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {NAV_ITEMS.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    gap: 11,
                    padding: "10px 14px",
                    borderRadius: 12,
                    fontWeight: active ? 600 : 500,
                    fontSize: 14,
                    color: active ? "var(--text-primary)" : "var(--text-secondary)",
                    transition: "color 0.18s ease",
                  }}
                >
                  {active ? (
                    <motion.span
                      layoutId="web-shell-active-rail"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: 12,
                        background: "var(--brand-crimson-tint)",
                        borderLeft: "3px solid var(--brand-crimson)",
                      }}
                    />
                  ) : null}
                  <span style={{ position: "relative", zIndex: 1, display: "inline-flex" }}>
                    <Icon size={17} />
                  </span>
                  <span style={{ position: "relative", zIndex: 1 }}>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span
            className={`veil-badge ${
              paymentGateway.mode === "anoma_live" ? "veil-badge-shielded" : "veil-badge-warning"
            }`}
            style={{ alignSelf: "flex-start" }}
          >
            {paymentGateway.mode === "anoma_live" ? "Network Connected" : "Preview Mode"}
          </span>

          <button
            type="button"
            className="veil-btn veil-btn-secondary"
            style={{ width: "100%", justifyContent: "space-between", fontSize: 13, minHeight: 40 }}
            onClick={toggleTheme}
            aria-label={themeMode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            <span>{themeMode === "dark" ? "Dark Mode" : "Light Mode"}</span>
            <SunMoonIcon mode={themeMode} size={15} />
          </button>

          <Link
            href="/"
            style={{
              fontSize: 12,
              color: "var(--text-muted)",
              padding: "4px 2px",
            }}
          >
            ← Back to Public Website
          </Link>
        </div>
      </aside>

      <main className="veil-main">
        <header
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>{title}</h1>
            {subtitle ? (
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>{subtitle}</p>
            ) : null}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {action}
            {session ? (
              <Link
                href="/settings"
                className="veil-btn veil-btn-secondary"
                style={{ minHeight: 40, padding: "0 14px", fontSize: 13 }}
              >
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: "var(--brand-crimson)",
                    color: "#fff",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {displayName.slice(0, 1).toUpperCase()}
                </span>
                <span>{displayName}</span>
              </Link>
            ) : (
              <button
                type="button"
                className="veil-btn veil-btn-secondary"
                style={{ minHeight: 40, padding: "0 14px", fontSize: 13 }}
                onClick={() => setAuthOpen(true)}
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {children}
      </main>

      <nav className="veil-mobile-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
                fontSize: 11,
                fontWeight: active ? 700 : 500,
                color: active ? "var(--brand-crimson)" : "var(--text-secondary)",
                padding: "4px 8px",
              }}
            >
              <Icon size={16} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <WebAuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
