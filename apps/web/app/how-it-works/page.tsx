"use client";

import { AnimatedNumber } from "@/components/AnimatedNumber";
import { DeferredViewport } from "@/components/DeferredViewport";
import { Motion3DCard } from "@/components/Motion3DCard";
import { PublicHeader } from "@/components/PublicHeader";
import ScanGridButton from "@/components/originkit/ui/hero-90/scan-grid-button";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useWebApp } from "../../components/WebAppProvider";

const OnyxRiddle = dynamic(() => import("@/components/originkit/ui/hero-90/onyx-riddle"), { ssr: false });
const LilacJelly = dynamic(() => import("@/components/originkit/ui/lilac-jelly"), { ssr: false });
const VaneFooterSection = dynamic(() => import("@/components/originkit/footer-05"), { ssr: false });

const JOURNEY_STEPS = [
  {
    step: "01",
    badge: "On-device setup",
    title: "Initialize your shielded keyring",
    body: "Sign in and generate a non-custodial Anoma keyring directly inside device SecureStore or Keychain, protected by Face ID or device passcode.",
  },
  {
    step: "02",
    badge: "Group creation",
    title: "Create a shared bill or trip pool",
    body: "Set a group contribution goal and currency without exposing your total wallet balance or external financial history to peers.",
  },
  {
    step: "03",
    badge: "WhatsApp sharing",
    title: "Deliver an invite or request link",
    body: "Share a validated deep link right into WhatsApp so friends open the invite on mobile or web, verify the request details, and join safely.",
  },
  {
    step: "04",
    badge: "Shielded settlement",
    title: "Pay friends quietly in one step",
    body: "Construct single or multi-recipient shielded transfers through @veil/payments with idempotency protection and honest status tracking.",
  },
] as const;

export default function HowItWorksPage() {
  const mainRef = useRef<HTMLElement>(null);
  const { themeMode } = useWebApp();

  useEffect(() => {
    const container = mainRef.current;
    if (!container) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".how-hero-card", {
        rotateX: 8,
        y: 24,
        opacity: 0.4,
        transformPerspective: 1400,
        duration: 0.85,
        ease: "power3.out",
      });

      gsap.from(".how-steps .veil-gsap-card", {
        rotateX: 16,
        rotateY: -5,
        y: 42,
        opacity: 0,
        transformPerspective: 1200,
        duration: 0.75,
        stagger: 0.14,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".how-steps",
          start: "top 85%",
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
          <div
            className="how-hero-card"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              alignItems: "center",
              gap: 32,
              padding: "clamp(28px, 4vw, 48px)",
              borderRadius: 28,
              background: "var(--bg-surface-low)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
              <span className="veil-badge veil-badge-shielded">End-to-End Flow</span>

              <div style={{ width: "min(100%, 290px)", height: "clamp(112px, 18vw, 150px)", marginLeft: -10, marginBlock: "-18px -10px" }}>
                <LilacJelly
                  text="FLOW"
                  size={390}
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
                    studioFloor: "#540C17",
                    glowRest: "#C0001A",
                    glowRestOpacity: themeMode === "dark" ? 20 : 10,
                    glowHover: "#FF2E49",
                    glowHoverOpacity: themeMode === "dark" ? 55 : 36,
                    glowBlur: 38,
                  }}
                />
              </div>

              <h1 style={{ fontSize: "clamp(2rem, 3.8vw, 2.95rem)", lineHeight: 1.08, fontWeight: 700 }}>
                <span className="sr-only">Flow — </span>From WhatsApp chat to quiet settlement.
              </h1>

              <p style={{ fontSize: 15.5, lineHeight: 1.6, color: "var(--text-secondary)", maxWidth: 480 }}>
                VEIL brings shielded payment ergonomics into everyday social splitting—so friends get
                consumer-grade simplicity without crypto jargon.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <ScanGridButton
                  label="Try Web Companion"
                  padding="12px 20px"
                  rounded={999}
                  gap={10}
                  colors={{ fill: "#c0001a", hoverFill: "#131313", textColor: "#ffffff", hoverTextColor: "#ffffff" }}
                  border={{ borderColor: "rgba(223,20,47,0.5)", borderStyle: "solid", borderWidth: 1 }}
                  scan={{ color: "#ff4d64", speed: 50 }}
                  font={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600 }}
                  addIcon
                  icon={{ side: "right", size: 14, type: "symbol", symbol: "→", color: "#ffffff", hoverColor: "#ff4d64" }}
                  link="/app"
                />
                <Link href="/shared-pools" className="veil-btn veil-btn-secondary">
                  Explore Shared Pools
                </Link>
              </div>
            </div>

            <div
              style={{
                height: "clamp(300px, 42vw, 400px)",
                borderRadius: 24,
                background: "radial-gradient(75% 75% at 50% 50%, rgba(192,0,26,0.22), transparent 72%), #131313",
                border: "1px solid var(--border-subtle)",
                position: "relative",
                overflow: "hidden",
              }}
              aria-label="Interactive 3D VEIL workflow cube"
            >
              <OnyxRiddle
                words={["KEYS", "LINK", "JOIN", "PAID"]}
                background="transparent"
                grid="3"
                textColor="#F5ECEC"
                colors={{ body: "#181616", panel: "#C0001A", glow: "#FF4D64" }}
                scale={74}
                twist={-3}
                speed={5}
                parallax={10}
                drag
                style={{ minWidth: 0, minHeight: 0 }}
              />
            </div>
          </div>
        </section>

        <section className="landing-container landing-section how-steps" style={{ transformStyle: "preserve-3d" }}>
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 28, fontWeight: 700 }}>Four steps under the hood</h2>
            <p style={{ fontSize: 15, color: "var(--text-secondary)", marginTop: 6 }}>
              Clean architecture built across Expo React Native, Next.js, Supabase RLS, and Anoma.
            </p>
          </div>

          <div className="veil-grid-2" style={{ perspective: 1200 }}>
            {JOURNEY_STEPS.map((item) => (
              <Motion3DCard key={item.step}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="veil-mono" style={{ fontSize: 13, fontWeight: 700, color: "var(--brand-crimson)" }}>
                    STEP <AnimatedNumber from={0} to={Number(item.step)} padZero={2} duration={0.8} />
                  </span>
                  <span className="veil-badge veil-badge-neutral">{item.badge}</span>
                </div>
                <h3 style={{ fontSize: 20, fontWeight: 700 }}>{item.title}</h3>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>{item.body}</p>
              </Motion3DCard>
            ))}
          </div>
        </section>
      </main>

      <DeferredViewport minHeight={520}>
        <VaneFooterSection />
      </DeferredViewport>
    </div>
  );
}
