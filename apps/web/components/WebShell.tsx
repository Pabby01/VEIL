"use client";

import { veilBrand } from "@veil/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useWebApp } from "./WebAppProvider";

const NAV_ITEMS = [
  { href: "/app", label: "Overview" },
  { href: "/groups", label: "Groups" },
  { href: "/requests", label: "Requests" },
  { href: "/activity", label: "Activity" },
  { href: "/settings", label: "Settings" },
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

  const isActive = (href: string) =>
    href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="veil-shell">
      <aside className="veil-rail" aria-label="Primary navigation">
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <Link href="/" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: 22,
                  letterSpacing: 2,
                }}
              >
                {veilBrand.name}
              </span>
              <span className="veil-badge veil-badge-shielded">Shielded</span>
            </div>
            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              {veilBrand.subTagline}
            </span>
          </Link>

          <nav style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 12,
                    fontWeight: active ? 600 : 500,
                    fontSize: 14,
                    background: active ? "var(--brand-crimson-tint)" : "transparent",
                    color: active ? "var(--text-primary)" : "var(--text-secondary)",
                    borderLeft: active
                      ? "3px solid var(--brand-crimson)"
                      : "3px solid transparent",
                  }}
                >
                  {item.label}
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
            style={{ width: "100%", justifyContent: "space-between", fontSize: 13 }}
            onClick={toggleTheme}
            aria-label={themeMode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            <span>{themeMode === "dark" ? "Dark Mode" : "Light Mode"}</span>
            <span aria-hidden="true">{themeMode === "dark" ? "☾" : "☀"}</span>
          </button>
          <p style={{ fontSize: 11, color: "var(--text-muted)", lineHeight: 1.4 }}>
            {dataStore.mode === "supabase_rls" ? "Cloud synced" : "Local session"} • Private vault
            stays on your mobile device.
          </p>
        </div>
      </aside>

      <main className="veil-main">
        <header
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>{title}</h1>
            {subtitle ? (
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>{subtitle}</p>
            ) : null}
          </div>
          {action}
        </header>

        {children}
      </main>

      <nav className="veil-mobile-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                fontSize: 12,
                fontWeight: active ? 700 : 500,
                color: active ? "var(--brand-crimson)" : "var(--text-secondary)",
                padding: "4px 8px",
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
