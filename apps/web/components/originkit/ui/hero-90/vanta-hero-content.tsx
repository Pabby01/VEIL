/* eslint-disable */
// @ts-nocheck
// Delivered by Originkit · adapted to VEIL brand & theme
"use client";

import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import dynamic from "next/dynamic";

import { AnimatedNumber } from "@/components/AnimatedNumber";
import { useWebApp } from "@/components/WebAppProvider";
import ScanGridButton from "@/components/originkit/ui/hero-90/scan-grid-button";
import { michroma, switzer } from "@/components/originkit/ui/hero-90/fonts";

const OnyxRiddle = dynamic(() => import("@/components/originkit/ui/hero-90/onyx-riddle"), {
  ssr: false,
});

const LilacJelly = dynamic(() => import("@/components/originkit/ui/lilac-jelly"), {
  ssr: false,
  loading: () => (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: "100%",
        fontFamily: "var(--font-display), system-ui, sans-serif",
        fontSize: "clamp(48px, 6vw, 72px)",
        fontWeight: 700,
        letterSpacing: "0.02em",
      }}
    >
      SHARE
    </span>
  ),
});

const SOFT = { type: "spring" as const, bounce: 0.1, duration: 0.9 };
const FLUID = { type: "spring" as const, bounce: 0, duration: 0.5 };

const STAT_FONT = {
  fontFamily: "var(--font-display), system-ui, sans-serif",
  fontSize: "44px",
  fontWeight: 700,
  letterSpacing: "-0.03em",
  lineHeight: "1em",
};

const SWEEP = {
  type: "tween" as const,
  duration: 0.7,
  ease: "easeOut" as const,
};

const BTN_COLORS = {
  fill: "#c0001a",
  hoverFill: "#131313",
  textColor: "#FFFFFF",
  hoverTextColor: "#FFDADD",
};

const BTN_BORDER = {
  borderColor: "rgba(223, 20, 47, 0.55)",
  borderStyle: "solid",
  borderWidth: 1,
};

const BTN_SCAN = { color: "#ff4d64", speed: 50 };

const BTN_ICON = {
  side: "right",
  size: 14,
  type: "symbol",
  symbol: "→",
  color: "#FFFFFF",
  hoverColor: "#ff4d64",
  padding: 0,
  rounded: 0,
};

const BTN_FONT = {
  fontFamily: "var(--font-display), system-ui, sans-serif",
  fontSize: 13,
  fontWeight: 600,
  letterSpacing: "0.01em",
  lineHeight: "1.2em",
};

const FINISHES = [
  { id: "onyx", label: "Onyx", body: "#181616", panel: "#2A2626", glow: "#C0001A", swatch: "#181616" },
  { id: "slate", label: "Slate", body: "#2D2F35", panel: "#454952", glow: "#DF142F", swatch: "#5D626D" },
  { id: "crimson", label: "Crimson", body: "#181616", panel: "#C0001A", glow: "#FF4D64", swatch: "#C0001A" },
] as const;

type Finish = (typeof FINISHES)[number]["id"];

// Four-letter VEIL concepts etched across the 3D puzzle cube faces.
const WORDS = ["VEIL", "HIDE", "POOL", "SAFE"];

export default function VantaHero() {
  const rootRef = useRef<HTMLDivElement>(null);
  const { themeMode } = useWebApp();
  const [finish, setFinish] = useState<Finish>("crimson");
  const [walk, setWalk] = useState(true);
  const [log, setLog] = useState<string[]>(["Vault ready · non-custodial"]);
  const [turn, setTurn] = useState(0);
  const [near, setNear] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  const say = (s: string) => setLog((l) => [s, ...l].slice(0, 3));

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const sync = () => setIsCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const host = rootRef.current;
    if (!host) return;
    let last = 0;
    const move = (e: PointerEvent) => {
      const now = performance.now();
      if (now - last < 80) return;
      last = now;
      const r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      setTurn(Math.round(x * 70));
      setNear(Math.hypot(x, y) < 0.22);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const f = FINISHES.find((x) => x.id === finish) ?? FINISHES[0];
  const status = near ? "Tracking pointer" : walk ? "Shielded" : "Paused";
  const inkColor = themeMode === "dark" ? "#FFFFFF" : "#131313";

  return (
    <MotionConfig reducedMotion="user" transition={SOFT}>
      <div
        ref={rootRef}
        className={`vt ${michroma.variable} ${switzer.variable}`}
      >
        <motion.span
          className="vt-word"
          aria-hidden="true"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        >
          VEIL
        </motion.span>

        {/* Interactive 3D puzzle cube (drag to spin, picks up theme & finish) */}
        <div
          className="vt-glass"
          aria-label="Interactive 3D VEIL puzzle cube spelling VEIL, HIDE, POOL, and SAFE. Drag to spin."
          role="img"
        >
          <OnyxRiddle
            words={WORDS}
            background="transparent"
            grid="2"
            font={{ fontFamily: michroma.style.fontFamily, fontWeight: 400, fontStyle: "normal" }}
            textColor="#F5ECEC"
            colors={{ body: f.body, panel: f.panel, glow: f.glow }}
            scale={isCompact ? 54 : 74}
            twist={-3}
            speed={walk ? 5 : 0}
            parallax={10}
            drag
            placement={isCompact ? { x: 0, y: 17, angle: 0, tilt: 0 } : { x: 6, y: 1, angle: 0, tilt: 0 }}
            style={{ minWidth: 0, minHeight: 0 }}
          />
        </div>

        {/* Left Hero Editorial Copy + LilacJelly interactive headline word */}
        <motion.div
          className="vt-mission"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SOFT, delay: 0.25 }}
        >
          <span className="veil-badge veil-badge-shielded" style={{ alignSelf: "flex-start" }}>
            Protected by Anoma Privacy
          </span>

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
            <h1 className="vt-head">
              <span className="sr-only">Share </span>expenses without sharing your life.
            </h1>
          </div>

          <p className="vt-mission-sub">
            Split dinners, pool trip funds over WhatsApp, and send everyday payments—keeping your
            balance strictly private.
          </p>

          <div className="vt-mission-actions">
            <ScanGridButton
              label="Launch VEIL on Web"
              font={BTN_FONT}
              padding="12px 20px"
              rounded={999}
              gap={10}
              colors={BTN_COLORS}
              border={BTN_BORDER}
              scan={BTN_SCAN}
              glitchIntensity={0.08}
              addIcon
              icon={BTN_ICON}
              link="/app"
            />
            <motion.a
              href="#features"
              className="veil-btn veil-btn-secondary"
              style={{ minHeight: 42 }}
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Explore Features
            </motion.a>
          </div>
        </motion.div>

        {/* Right Floating Glass Card: Live Shielded Vault Status */}
        <motion.aside
          className="vt-tele"
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...SOFT, delay: 0.45 }}
        >
          <div className="vt-tele-head">
            <b>Shielded Vault</b>
            <span>
              <i data-on={near || walk ? "" : undefined} />
              {status}
            </span>
          </div>
          <dl>
            <div>
              <dt>Tilt</dt>
              <dd>{turn}°</dd>
            </div>
            <div>
              <dt>Cube</dt>
              <dd>{walk ? "Solve" : "Hold"}</dd>
            </div>
            <div>
              <dt>State</dt>
              <dd>Zero-Leak</dd>
            </div>
          </dl>
          <ul className="vt-log" aria-label="Vault status updates">
            {log.map((l, k) => (
              <motion.li
                key={`${l}-${log.length}-${k}`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1 - k * 0.28, y: 0 }}
                transition={FLUID}
              >
                {l}
              </motion.li>
            ))}
          </ul>
        </motion.aside>

        {/* Bottom-Left Animated Counter Stat */}
        <motion.div
          className="vt-stat"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SOFT, delay: 0.45 }}
        >
          <AnimatedNumber
            from={0}
            to={100}
            suffix="%"
            duration={1.15}
            style={{ ...STAT_FONT, color: inkColor }}
          />
          <span>Private personal balances — peers only see group splits</span>
        </motion.div>

        {/* Bottom-Right Finish & Motion Console */}
        <motion.div
          className="vt-console"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SOFT, delay: 0.65 }}
        >
          <div className="vt-seg" role="radiogroup" aria-label="Cube finish">
            {FINISHES.map((x) => (
              <motion.button
                key={x.id}
                role="radio"
                aria-checked={finish === x.id}
                data-on={finish === x.id || undefined}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setFinish(x.id);
                  say(`Finish · ${x.label}`);
                }}
              >
                <i style={{ background: x.swatch }} />
                <em>{x.label}</em>
              </motion.button>
            ))}
          </div>
          <motion.button
            className="vt-walk"
            data-on={walk || undefined}
            aria-pressed={walk}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setWalk(!walk);
              say(walk ? "Cube paused" : "Cube solving");
            }}
          >
            {walk ? "Pause" : "Solve"}
          </motion.button>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
