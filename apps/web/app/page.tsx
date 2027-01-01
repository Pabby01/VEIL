"use client";

import VantaHeroSection from "@/components/originkit/hero-90";
import { DeferredViewport } from "@/components/DeferredViewport";
import { Motion3DCard } from "@/components/Motion3DCard";
import { PublicHeader } from "@/components/PublicHeader";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef } from "react";

const CrumpleCardCarousel = dynamic(
  () => import("@/components/originkit/ui/crumple-card-carousel"),
  { ssr: false }
);

const VaneFooterSection = dynamic(() => import("@/components/originkit/footer-05"), {
  ssr: false,
});

const VEIL_FEATURE_CARDS = [
  {
    image: { src: "/images/carousel/card-01-dashboard.jpg", alt: "VEIL Mobile Home Dashboard" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-02-whatsapp.jpg", alt: "WhatsApp Group Invitations" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-03-vault.jpg", alt: "VEIL Hardware Vault Security Settings" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-04-privacy.jpg", alt: "Zero Public Balances Privacy Model" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-05-requests.jpg", alt: "Structured Payment Requests" },
    imageY: 0,
  },
  {
    image: { src: "/images/carousel/card-06-settlements.jpg", alt: "Multi-Recipient Group Settlements" },
    imageY: 0,
  },
];

export default function PublicLandingPage() {
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const container = mainRef.current;
    if (!container) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.from(".landing-carousel-stage", {
        rotateX: 11,
        y: 44,
        scale: 0.96,
        opacity: 0.4,
        transformPerspective: 1400,
        transformOrigin: "center top",
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".landing-carousel-stage",
          start: "top 86%",
          end: "top 38%",
          scrub: 0.6,
        },
      });

      gsap.from("#features .veil-gsap-card", {
        rotateX: 14,
        rotateY: -5,
        y: 38,
        opacity: 0,
        transformPerspective: 1200,
        duration: 0.75,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#features .veil-grid-3",
          start: "top 85%",
          once: true,
        },
      });

      gsap.from("#how-it-works .veil-gsap-card", {
        rotateX: 14,
        rotateY: 5,
        y: 38,
        opacity: 0,
        transformPerspective: 1200,
        duration: 0.75,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#how-it-works .veil-grid-3",
          start: "top 85%",
          once: true,
        },
      });

      gsap.from(".landing-cta-band", {
        rotateX: 9,
        y: 34,
        scale: 0.97,
        opacity: 0,
        transformPerspective: 1400,
        duration: 0.85,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".landing-cta-band",
          start: "top 88%",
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
        <VantaHeroSection />

        <section id="features" className="landing-container landing-section" style={{ transformStyle: "preserve-3d" }}>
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

          <DeferredViewport
            className="landing-carousel-stage"
            minHeight={360}
            aria-label="VEIL features and app preview carousel"
          >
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
          </DeferredViewport>

          <div className="veil-grid-3" style={{ perspective: 1200 }}>
            <Motion3DCard>
              <span className="veil-badge veil-badge-shielded" style={{ alignSelf: "flex-start" }}>
                Zero Public Balances
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>Your money stays invisible</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                Friends see that you contributed to a group—never your total balance, savings, or
                other transactions.
              </p>
            </Motion3DCard>

            <Motion3DCard>
              <span className="veil-badge veil-badge-neutral" style={{ alignSelf: "flex-start" }}>
                WhatsApp Ready
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>Invite friends in seconds</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                Share one-tap invitation links directly in WhatsApp group chats so friends can join
                and settle splits fast.
              </p>
            </Motion3DCard>

            <Motion3DCard>
              <span className="veil-badge veil-badge-neutral" style={{ alignSelf: "flex-start" }}>
                Device Hardware Vault
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>Keys never leave your phone</h3>
              <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                Protected by Face ID and device hardware security. VEIL servers never hold or see
                your spending credentials.
              </p>
            </Motion3DCard>
          </div>
        </section>

        <section id="how-it-works" className="landing-container landing-section" style={{ transformStyle: "preserve-3d" }}>
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 28, fontWeight: 700 }}>How VEIL works</h2>
            <p style={{ fontSize: 15, color: "var(--text-secondary)", marginTop: 6 }}>
              Three steps from group chat to settled bill—zero crypto jargon required.
            </p>
          </div>
          <div className="veil-grid-3" style={{ perspective: 1200 }}>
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
              <Motion3DCard key={item.step}>
                <span className="veil-mono" style={{ fontSize: 13, fontWeight: 700, color: "var(--brand-crimson)" }}>
                  STEP {item.step}
                </span>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>{item.title}</h3>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                  {item.body}
                </p>
              </Motion3DCard>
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
              <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link href="/app" className="veil-btn veil-btn-primary">
                  Open Web App
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link href="/groups" className="veil-btn veil-btn-hero">
                  Create a Group
                </Link>
              </motion.div>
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
