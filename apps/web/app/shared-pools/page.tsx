"use client";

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

const CrumpleCardCarousel = dynamic(
  () => import("@/components/originkit/ui/crumple-card-carousel"),
  { ssr: false }
);
const LilacJelly = dynamic(() => import("@/components/originkit/ui/lilac-jelly"), { ssr: false });
const VaneFooterSection = dynamic(() => import("@/components/originkit/footer-05"), { ssr: false });

const POOL_CARDS = [
  { image: { src: "/images/carousel/card-02-whatsapp.jpg", alt: "WhatsApp Group Splits" }, imageY: 0 },
  { image: { src: "/images/carousel/card-05-requests.jpg", alt: "Payment Requests" }, imageY: 0 },
  { image: { src: "/images/carousel/card-06-settlements.jpg", alt: "Multi-Recipient Settlements" }, imageY: 0 },
  { image: { src: "/images/carousel/card-04-privacy.jpg", alt: "Zero Public Balances" }, imageY: 0 },
];

const USE_CASES = [
  {
    tag: "Travel & Trips",
    title: "Weekend trips & shared stays",
    body: "Pool flights, villas, and transport costs in one group while keeping everyone's private wallet balance hidden.",
    href: "/groups",
    cta: "Open Groups",
  },
  {
    tag: "Dinners & Nights Out",
    title: "Split the table in seconds",
    body: "Generate a structured payment request link and drop it straight into the WhatsApp chat right at the table.",
    href: "/requests",
    cta: "Create Request",
  },
  {
    tag: "Multi-Recipient",
    title: "Settle hosts & expenses together",
    body: "Pay up to multiple group recipients in one shielded workflow backed by @veil/payments.",
    href: "/activity",
    cta: "View Activity",
  },
] as const;

export default function SharedPoolsPage() {
  const mainRef = useRef<HTMLElement>(null);
  const { themeMode } = useWebApp();

  useEffect(() => {
    const container = mainRef.current;
    if (!container) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".pools-hero", {
        rotateX: 8,
        y: 26,
        opacity: 0.4,
        transformPerspective: 1400,
        duration: 0.85,
        ease: "power3.out",
      });

      gsap.from(".pools-grid .veil-gsap-card", {
        rotateX: 14,
        rotateY: 6,
        y: 38,
        opacity: 0,
        transformPerspective: 1200,
        duration: 0.75,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".pools-grid",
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
            className="pools-hero"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: 32,
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
              <span className="veil-badge veil-badge-shielded">Social Payments</span>

              <div style={{ width: "min(100%, 340px)", height: "clamp(112px, 18vw, 154px)", marginLeft: -10, marginBlock: "-18px -10px" }}>
                <LilacJelly
                  text="GROUPS"
                  size={390}
                  depth={26}
                  speed={45}
                  autoSweep
                  background="transparent"
                  restColor={themeMode === "dark" ? "#F5ECEC" : "#1C191A"}
                  hoverColor={themeMode === "dark" ? "#DF142F" : "#C0001A"}
                  font={{ fontFamily: "Outfit", fontWeight: 700 }}
                  placement={{ x: -8, y: 0, angle: 0, tilt: 0 }}
                  advanced={{
                    condense: 92,
                    tracking: 5,
                    rimColor: "#FFDADD",
                    studioTop: "#FFFFFF",
                    studioFloor: "#540C17",
                    glowRest: "#C0001A",
                    glowRestOpacity: themeMode === "dark" ? 20 : 10,
                    glowHover: "#FF2E49",
                    glowHoverOpacity: themeMode === "dark" ? 56 : 38,
                    glowBlur: 38,
                  }}
                />
              </div>

              <h1 style={{ fontSize: "clamp(2rem, 3.9vw, 3rem)", lineHeight: 1.08, fontWeight: 700 }}>
                <span className="sr-only">Groups — </span>Shared pools built for real-world chats.
              </h1>

              <p style={{ fontSize: 15.5, lineHeight: 1.6, color: "var(--text-secondary)", maxWidth: 480 }}>
                Coordinate shared targets, invite friends with one WhatsApp link, and confirm splits
                without leaking personal account history.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <ScanGridButton
                  label="Create a Group"
                  padding="12px 20px"
                  rounded={999}
                  gap={10}
                  colors={{ fill: "#c0001a", hoverFill: "#131313", textColor: "#ffffff", hoverTextColor: "#ffffff" }}
                  border={{ borderColor: "rgba(223,20,47,0.5)", borderStyle: "solid", borderWidth: 1 }}
                  scan={{ color: "#ff4d64", speed: 50 }}
                  font={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600 }}
                  addIcon
                  icon={{ side: "right", size: 14, type: "symbol", symbol: "→", color: "#ffffff", hoverColor: "#ff4d64" }}
                  link="/groups"
                />
                <Link href="/requests" className="veil-btn veil-btn-secondary">
                  Request Payment
                </Link>
              </div>
            </div>

            <div
              style={{
                height: "clamp(360px, 48vw, 460px)",
                borderRadius: 28,
                border: "1px solid var(--border-subtle)",
                background: "radial-gradient(75% 85% at 50% 45%, rgba(192, 0, 26, 0.16), transparent 72%), #131313",
                overflow: "hidden",
              }}
              aria-label="Vertical 3D showcase of shared pool features"
            >
              <CrumpleCardCarousel
                images={POOL_CARDS}
                itemWidth={540}
                itemHeight={438}
                gap={-80}
                radius={12}
                speed={16}
                hold={1700}
                crumple={92}
                direction="vertical"
                background="transparent"
                advanced={{
                  paper: "#1C1A1A",
                  glow: 16,
                  shadow: 44,
                  pitch: 84,
                  ambient: 68,
                  lightAngle: 135,
                }}
                style={{ minWidth: 0, minHeight: 0, width: "100%", height: "100%" }}
              />
            </div>
          </div>
        </section>

        <section className="landing-container landing-section pools-grid" style={{ transformStyle: "preserve-3d" }}>
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 28, fontWeight: 700 }}>Built for every group moment</h2>
            <p style={{ fontSize: 15, color: "var(--text-secondary)", marginTop: 6 }}>
              Jump straight into any shared workflow inside the VEIL web companion.
            </p>
          </div>

          <div className="veil-grid-3" style={{ perspective: 1200 }}>
            {USE_CASES.map((item) => (
              <Motion3DCard key={item.title}>
                <span className="veil-badge veil-badge-neutral" style={{ alignSelf: "flex-start" }}>
                  {item.tag}
                </span>
                <h3 style={{ fontSize: 19, fontWeight: 700 }}>{item.title}</h3>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55, flex: 1 }}>
                  {item.body}
                </p>
                <Link href={item.href} className="veil-btn veil-btn-secondary" style={{ alignSelf: "flex-start" }}>
                  {item.cta}
                </Link>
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
