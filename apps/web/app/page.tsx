"use client";

import CrumpleCardCarousel from "@/components/originkit/ui/crumple-card-carousel";
import LilacJelly from "@/components/originkit/ui/lilac-jelly";
import VaneFooterSection from "@/components/originkit/footer-05";
import { veilBrand } from "@veil/ui";
import Link from "next/link";
import { useState } from "react";
import { useWebApp } from "../components/WebAppProvider";

const VEIL_FEATURE_CARDS = [
  {
    image: { src: "/images/carousel/card-01-dashboard.png", alt: "VEIL Mobile Home Dashboard" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-02-whatsapp.png", alt: "WhatsApp Group Invitations" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-03-vault.png", alt: "VEIL Hardware Vault Security Settings" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-04-privacy.png", alt: "Zero Public Balances Privacy Model" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-05-requests.png", alt: "Structured Payment Requests" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-06-settlements.png", alt: "Multi-Recipient Group Settlements" },
    imageY: 0,
  },
];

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

function EyeGlyph({ hidden }: { hidden: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {hidden ? <line x1="3" y1="3" x2="21" y2="21" /> : null}
    </svg>
  );
}

export default function PublicLandingPage() {
  const { themeMode, toggleTheme } = useWebApp();
  const [previewHidden, setPreviewHidden] = useState(false);

  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-container landing-header-inner">
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: "var(--brand-crimson)",
                color: "#fff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 16,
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
          </Link>

          <nav className="landing-links" aria-label="Landing navigation">
            <a href="#features">Privacy</a>
            <a href="#how-it-works">How it works</a>
            <a href="#use-cases">Groups</a>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={toggleTheme}
              className="veil-btn veil-btn-secondary"
              style={{ width: 40, minHeight: 40, padding: 0 }}
              aria-label={themeMode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              <SunMoonIcon mode={themeMode} />
            </button>
            <Link href="/app" className="veil-btn veil-btn-primary" style={{ minHeight: 40 }}>
              Open Web App
            </Link>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <section className="landing-container landing-hero">
          <div style={{ display: "flex", flexDirection: "column", gap: 18, alignItems: "flex-start" }}>
            <span className="veil-badge veil-badge-shielded">Protected by Anoma Privacy</span>
            <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
              <div className="landing-hero-jelly">
                <LilacJelly
                  text="SHARE"
                  size={400}
                  depth={26}
                  speed={45}
                  autoSweep
                  background="transparent"
                  restColor={themeMode === "dark" ? "#F5ECEC" : "#1C191A"}
                  hoverColor={themeMode === "dark" ? "#DF142F" : "#C0001A"}
                  font={{ fontFamily: "Outfit", fontWeight: 700 }}
                  placement={{ x: -10, y: 0, angle: 0, tilt: 0 }}
                  advanced={{
                    condense: 94,
                    tracking: 5,
                    rimColor: "#FFDADD",
                    studioTop: "#FFFFFF",
                    studioFloor: themeMode === "dark" ? "#540C17" : "#6E1824",
                    glowRest: "#C0001A",
                    glowRestOpacity: themeMode === "dark" ? 20 : 10,
                    glowHover: "#FF2E49",
                    glowHoverOpacity: themeMode === "dark" ? 58 : 38,
                    glowBlur: 40,
                  }}
                />
              </div>
              <h1 className="landing-hero-title">
                <span className="sr-only">Share </span>expenses without sharing your life.
              </h1>
            </div>
            <p
              style={{
                fontSize: 17,
                lineHeight: 1.6,
                color: "var(--text-secondary)",
                maxWidth: 540,
              }}
            >
              Split dinners, pool trip funds over WhatsApp, and send everyday payments to friends—while
              keeping your account balance and personal financial history strictly private.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, paddingTop: 4 }}>
              <Link href="/app" className="veil-btn veil-btn-primary">
                Launch VEIL on Web
              </Link>
              <a href="#how-it-works" className="veil-btn veil-btn-secondary">
                See How It Works
              </a>
            </div>
            <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Available for iOS, Android, and instant WhatsApp invite links on the web.
            </p>
          </div>

          <div className="veil-card-hero" aria-label="Interactive product preview">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="veil-badge veil-badge-shielded">Private Account</span>
              <button
                type="button"
                onClick={() => setPreviewHidden((prev) => !prev)}
                className="veil-btn"
                aria-label={previewHidden ? "Show preview balance" : "Hide preview balance"}
                style={{
                  minHeight: 36,
                  width: 36,
                  padding: 0,
                  background: "var(--hero-pill)",
                  color: "var(--hero-fg)",
                }}
              >
                <EyeGlyph hidden={previewHidden} />
              </button>
            </div>

            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  color: "var(--hero-muted)",
                }}
              >
                GROUP SPLIT PREVIEW
              </div>
              <div className="veil-display veil-num" style={{ fontSize: 38, fontWeight: 700, marginTop: 4 }}>
                {previewHidden ? "$ ••••••" : "$0.00"}
              </div>
              <p style={{ fontSize: 13, color: "var(--hero-muted)", marginTop: 4 }}>
                Interactive UI preview · Toggle the eye icon above to mask balances anytime.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 10,
                paddingTop: 4,
              }}
            >
              <Link href="/groups" className="veil-btn veil-btn-hero">
                Create Group
              </Link>
              <Link
                href="/requests"
                className="veil-btn"
                style={{ background: "var(--hero-pill)", color: "var(--hero-fg)" }}
              >
                Split a Bill
              </Link>
            </div>
          </div>
        </section>

        <section id="features" className="landing-container landing-section">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 24,
            }}
          >
            <div>
              <h2 style={{ fontSize: 28, fontWeight: 700 }}>Built for everyday privacy</h2>
              <p style={{ fontSize: 15, color: "var(--text-secondary)", marginTop: 6 }}>
                Simple like a modern bank app, backed by zero-leak privacy underneath.
              </p>
            </div>
            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
              Drag, scroll, or click cards to explore VEIL
            </span>
          </div>

          <div className="landing-carousel-stage" aria-label="VEIL features and app preview carousel">
            <CrumpleCardCarousel
              images={VEIL_FEATURE_CARDS}
              itemWidth={620}
              itemHeight={504}
              gap={-90}
              radius={12}
              speed={14}
              hold={1800}
              crumple={92}
              scrollSens={35}
              dragSens={100}
              bounce={8}
              direction="horizontal"
              background="transparent"
              advanced={{
                paper: "#1C1A1A",
                glow: 16,
                shadow: 44,
                pitch: 86,
                ambient: 68,
                lightAngle: 135,
              }}
              style={{
                minWidth: 0,
                minHeight: 0,
                width: "100%",
                height: "100%",
              }}
            />
          </div>

          <div className="veil-grid-3">
            <article className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span className="veil-badge veil-badge-shielded" style={{ alignSelf: "flex-start" }}>
                Zero Public Balances
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>Your money stays invisible</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                Friends see that you contributed to a group—never your total balance, savings, or
                other transactions.
              </p>
            </article>

            <article className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span className="veil-badge veil-badge-neutral" style={{ alignSelf: "flex-start" }}>
                WhatsApp Ready
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>Invite friends in seconds</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                Share one-tap invitation links directly in WhatsApp group chats so friends can join
                and settle splits fast.
              </p>
            </article>

            <article className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span className="veil-badge veil-badge-neutral" style={{ alignSelf: "flex-start" }}>
                Device Hardware Vault
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>Keys never leave your phone</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                Protected by Face ID and device hardware security. VEIL servers never hold or see
                your spending credentials.
              </p>
            </article>
          </div>
        </section>

        <section id="how-it-works" className="landing-container landing-section">
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 28, fontWeight: 700 }}>How VEIL works</h2>
            <p style={{ fontSize: 15, color: "var(--text-secondary)", marginTop: 6 }}>
              Three steps from group chat to settled bill—zero crypto jargon required.
            </p>
          </div>
          <div className="veil-grid-3">
            {[
              {
                step: "01",
                title: "Create your private vault",
                body: "Sign up with your email and protect your local vault with Face ID or your device passcode in seconds.",
              },
              {
                step: "02",
                title: "Share a WhatsApp invite",
                body: "Open a shared pool for a trip, dinner, or gift and drop the invite link right into your group chat.",
              },
              {
                step: "03",
                title: "Split & settle privately",
                body: "Send individual or multi-recipient payments quietly while tracking group progress without leaking personal data.",
              },
            ].map((item) => (
              <div key={item.step} className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <span className="veil-mono" style={{ fontSize: 13, fontWeight: 700, color: "var(--brand-crimson)" }}>
                  STEP {item.step}
                </span>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>{item.title}</h3>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="use-cases" className="landing-container landing-section">
          <div className="landing-cta-band">
            <div style={{ maxWidth: 560, display: "flex", flexDirection: "column", gap: 8 }}>
              <h2 style={{ fontSize: 28, fontWeight: 700 }}>Ready to split without oversharing?</h2>
              <p style={{ fontSize: 15, color: "var(--hero-muted)", lineHeight: 1.55 }}>
                Open the VEIL web companion to create groups, manage payment requests, and generate
                WhatsApp invite links.
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/app" className="veil-btn veil-btn-primary">
                Open Web App
              </Link>
              <Link href="/groups" className="veil-btn veil-btn-hero">
                Create a Group
              </Link>
            </div>
          </div>
        </section>
      </main>

      <VaneFooterSection />
    </div>
  );
}
