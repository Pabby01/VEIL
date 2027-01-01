"use client";

import ScanGridButton from "@/components/originkit/ui/hero-90/scan-grid-button";
import { veilBrand } from "@veil/ui";
import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useWebApp } from "./WebAppProvider";

const PUBLIC_NAV = [
  { href: "/", label: "Overview" },
  { href: "/privacy", label: "Privacy" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/shared-pools", label: "Shared Pools" },
] as const;

const CTA_COLORS = {
  fill: "var(--hero-bg)",
  hoverFill: "#c0001a",
  textColor: "var(--hero-fg)",
  hoverTextColor: "#ffffff",
};

const CTA_BORDER = {
  borderColor: "rgba(223, 20, 47, 0.45)",
  borderStyle: "solid",
  borderWidth: 1,
};

const CTA_SCAN = { color: "#ff4d64", speed: 50 };

const CTA_ICON = {
  side: "right",
  size: 13,
  type: "symbol",
  symbol: "→",
  color: "#df142f",
  hoverColor: "#ffffff",
  padding: 0,
  rounded: 0,
};

const CTA_FONT = {
  fontFamily: "var(--font-display), system-ui, sans-serif",
  fontSize: 12.5,
  fontWeight: 600,
  letterSpacing: "0.02em",
  lineHeight: "1.2em",
};

function SunMoonIcon({ mode }: { mode: "dark" | "light" }) {
  return mode === "dark" ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

function VeilHexMark() {
  return (
    <svg className="veil-nav-hex" viewBox="0 0 28 28" aria-hidden="true">
      <path d="M14 2 25 8.5v11L14 26 3 19.5v-11Z" />
      <path d="M9 10l5 9 5-9" />
    </svg>
  );
}

export function PublicHeader() {
  const pathname = usePathname();
  const { themeMode, toggleTheme } = useWebApp();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 24);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  return (
    <header className="veil-vanta-header" data-scrolled={scrolled ? "true" : undefined}>
      <div className="landing-container veil-vanta-bar">
        <Link href="/" className="veil-vanta-brand">
          <motion.span
            whileHover={{ rotate: -8, scale: 1.06 }}
            transition={{ type: "spring", stiffness: 360, damping: 18 }}
            style={{ display: "inline-flex" }}
          >
            <VeilHexMark />
          </motion.span>
          <span className="veil-vanta-brand-text">
            <strong>{veilBrand.name}</strong>
            <em>{veilBrand.subTagline}</em>
          </span>
        </Link>

        <nav className="veil-vanta-pills" aria-label="Primary website navigation">
          {PUBLIC_NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="veil-vanta-pill"
                data-on={active || undefined}
              >
                {active ? (
                  <motion.span
                    layoutId="veil-nav-active-pill"
                    className="veil-vanta-pill-bg"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                ) : null}
                <span style={{ position: "relative", zIndex: 1 }}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="veil-vanta-actions">
          <motion.button
            type="button"
            onClick={toggleTheme}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            className="veil-btn veil-btn-secondary"
            style={{ width: 38, minHeight: 38, padding: 0 }}
            aria-label={themeMode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            <SunMoonIcon mode={themeMode} />
          </motion.button>
          <ScanGridButton
            label="Open Web App"
            font={CTA_FONT}
            padding="10px 16px"
            rounded={999}
            gap={8}
            colors={CTA_COLORS}
            border={CTA_BORDER}
            scan={CTA_SCAN}
            glitchIntensity={0.08}
            addIcon
            icon={CTA_ICON}
            link="/app"
          />
        </div>
      </div>

      {/* Compact mobile pill strip so subpages stay reachable on phones */}
      <nav className="veil-vanta-mobile-pills" aria-label="Mobile website navigation">
        {PUBLIC_NAV.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="veil-vanta-pill"
              data-on={active || undefined}
            >
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
