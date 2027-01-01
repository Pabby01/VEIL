"use client";

import { AnimatedNumber } from "@/components/AnimatedNumber";
import { DeferredViewport } from "@/components/DeferredViewport";
import { Motion3DCard } from "@/components/Motion3DCard";
import { PublicHeader } from "@/components/PublicHeader";
import ScanGridButton from "@/components/originkit/ui/hero-90/scan-grid-button";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef } from "react";

const FooterBg = dynamic(() => import("@/components/originkit/ui/footer-05/footer-bg"), { ssr: false });
const LilacJelly = dynamic(() => import("@/components/originkit/ui/lilac-jelly"), { ssr: false });
const VaneFooterSection = dynamic(() => import("@/components/originkit/footer-05"), { ssr: false });

const BOUNDARY_ROWS = [
  {
    layer: "Device SecureStore & Keychain",
    privateData: "Signing keys, nullifier secrets, decrypted resources",
    visibility: "Device hardware only — never transmitted",
  },
  {
    layer: "Group Pools (Supabase RLS)",
    privateData: "Group membership & self-attestation progress",
    visibility: "Visible only to verified group members",
  },
  {
    layer: "WhatsApp Deep Links",
    privateData: "Hashed invite token & target screen route",
    visibility: "Zero wallet addresses or spending permissions",
  },
  {
    layer: "Application Logs & Diagnostics",
    privateData: "Automatic redaction of keys, tags & bearer tokens",
    visibility: "Zero raw credentials or private notes logged",
  },
] as const;

export default function PrivacyPage() {
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const container = mainRef.current;
    if (!container) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".subpage-hero-stage", {
        rotateX: 8,
        y: 28,
        opacity: 0.4,
        transformPerspective: 1400,
        duration: 0.85,
        ease: "power3.out",
      });

      gsap.from(".privacy-stagger .veil-gsap-card", {
        rotateX: 14,
        rotateY: -5,
        y: 36,
        opacity: 0,
        transformPerspective: 1200,
        duration: 0.75,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".privacy-stagger",
          start: "top 85%",
          once: true,
        },
      });

      gsap.from(".privacy-table-reveal", {
        rotateX: 9,
        y: 34,
        opacity: 0,
        transformPerspective: 1400,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".privacy-table-reveal",
          start: "top 86%",
          once: true,
        },
      });
    }, container);

    return () => ctx.revert();
  }, []);

  return (
    <div className="landing-page">
      <PublicHeader />

      <main ref={mainRef} style={{ flex: 1, perspective: 1400 }}>
        <section className="landing-container landing-section">
          <div className="subpage-hero-stage">
            <FooterBg />
            <div style={{ position: "relative", zIndex: 2, display: "flex", flexDirection: "column", gap: 18, maxWidth: 680 }}>
              <span className="veil-badge veil-badge-shielded" style={{ alignSelf: "flex-start" }}>
                Zero-Leak Privacy Architecture
              </span>

              <div style={{ width: "min(100%, 380px)", height: "clamp(112px, 18vw, 154px)", marginLeft: -10, marginBlock: "-18px -10px" }}>
                <LilacJelly
                  text="PRIVACY"
                  size={390}
                  depth={26}
                  speed={45}
                  autoSweep
                  background="transparent"
                  restColor="#F5ECEC"
                  hoverColor="#DF142F"
                  font={{ fontFamily: "Outfit", fontWeight: 700 }}
                  placement={{ x: -8, y: 0, angle: 0, tilt: 0 }}
                  advanced={{
                    condense: 92,
                    tracking: 4,
                    rimColor: "#FFDADD",
                    studioTop: "#FFFFFF",
                    studioFloor: "#540C17",
                    glowRest: "#C0001A",
                    glowRestOpacity: 24,
                    glowHover: "#FF2E49",
                    glowHoverOpacity: 60,
                    glowBlur: 40,
                  }}
                />
              </div>

              <h1 style={{ fontSize: "clamp(2rem, 4vw, 3.1rem)", lineHeight: 1.08, fontWeight: 700 }}>
                <span className="sr-only">Privacy — </span>Group coordination without exposing your balance.
              </h1>

              <p style={{ fontSize: 16, lineHeight: 1.65, color: "#c8c2c2", maxWidth: 580 }}>
                VEIL separates social group coordination from personal spending authority. Keys stay on your
                hardware device, individual balances are never published to groups, and WhatsApp links stay
                isolated from signing credentials.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, paddingTop: 6 }}>
                <ScanGridButton
                  label="Inspect Vault Settings"
                  padding="12px 20px"
                  rounded={999}
                  gap={10}
                  colors={{ fill: "#c0001a", hoverFill: "#ffffff", textColor: "#ffffff", hoverTextColor: "#131313" }}
                  border={{ borderColor: "rgba(255,255,255,0.22)", borderStyle: "solid", borderWidth: 1 }}
                  scan={{ color: "#ff4d64", speed: 50 }}
                  font={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600 }}
                  addIcon
                  icon={{ side: "right", size: 14, type: "symbol", symbol: "→", color: "#ffffff", hoverColor: "#c0001a" }}
                  link="/settings"
                />
                <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    href="/how-it-works"
                    className="veil-btn"
                    style={{ background: "rgba(255,255,255,0.1)", color: "#ffffff", border: "1px solid rgba(255,255,255,0.16)" }}
                  >
                    See How It Works
                  </Link>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-container landing-section privacy-stagger" style={{ transformStyle: "preserve-3d" }}>
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 28, fontWeight: 700 }}>Four non-negotiable security boundaries</h2>
            <p style={{ fontSize: 15, color: "var(--text-secondary)", marginTop: 6 }}>
              Every layer of VEIL is engineered to prevent silent metadata and key leakage.
            </p>
          </div>

          <div className="veil-grid-2" style={{ perspective: 1200 }}>
            <Motion3DCard>
              <span className="veil-badge veil-badge-shielded" style={{ alignSelf: "flex-start" }}>
                Hardware Keyring
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 700 }}>Zero keys on backend servers</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                Spending keys and nullifier secrets are stored in native SecureStore / Keychain storage
                with optional Face ID gating—never written to AsyncStorage or Supabase tables.
              </p>
            </Motion3DCard>

            <Motion3DCard>
              <span className="veil-badge veil-badge-neutral" style={{ alignSelf: "flex-start" }}>
                Self-Attestation Model
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 700 }}>No leaking individual amounts</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                Group tables track membership and explicit payment attestations rather than claiming to
                read private shielded balances automatically.
              </p>
            </Motion3DCard>

            <Motion3DCard>
              <span className="veil-badge veil-badge-neutral" style={{ alignSelf: "flex-start" }}>
                Idempotent Submissions
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 700 }}>Replay & double-spend guards</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                Payment drafts carry deterministic idempotency keys, Zod payload checks, and safe-only GET
                retries so flaky networks never double-submit transfers.
              </p>
            </Motion3DCard>

            <Motion3DCard>
              <span className="veil-badge veil-badge-neutral" style={{ alignSelf: "flex-start" }}>
                Redacted Telemetry
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 700 }}>Strict log hygiene</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                Structured error reporters scrub sensitive tag paths, authorization tokens, and key material
                before errors reach diagnostics.
              </p>
            </Motion3DCard>
          </div>
        </section>

        <section className="landing-container landing-section privacy-table-reveal">
          <div className="veil-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
              <div>
                <h2 style={{ fontSize: 24, fontWeight: 700 }}>Data visibility matrix</h2>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", marginTop: 4 }}>
                  Clear boundary between local secrets and shared social state.
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                <AnimatedNumber
                  from={0}
                  to={100}
                  suffix="%"
                  duration={1.1}
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "38px",
                    fontWeight: 700,
                    lineHeight: "1em",
                    color: "var(--brand-crimson)",
                  }}
                />
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  client-side key storage (0 keys on server)
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              {BOUNDARY_ROWS.map((row) => (
                <div
                  key={row.layer}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 12,
                    padding: "14px 16px",
                    borderRadius: 14,
                    background: "var(--bg-surface-low)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <strong style={{ fontSize: 14 }}>{row.layer}</strong>
                  <span style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>{row.privateData}</span>
                  <span className="veil-badge veil-badge-shielded" style={{ justifySelf: "start", alignSelf: "center" }}>
                    {row.visibility}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <DeferredViewport minHeight={520}>
        <VaneFooterSection />
      </DeferredViewport>
    </div>
  );
}
