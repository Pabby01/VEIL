"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
import type { MouseEvent, ReactNode } from "react";

export function Motion3DCard({
  children,
  className = "veil-card",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);

  const rotateX = useSpring(rawY, { stiffness: 220, damping: 22 });
  const rotateY = useSpring(rawX, { stiffness: 220, damping: 22 });
  const spotlight = useMotionTemplate`radial-gradient(280px circle at ${glowX}% ${glowY}%, rgba(223, 20, 47, 0.14), transparent 72%)`;

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawX.set((px - 0.5) * 10);
    rawY.set((0.5 - py) * 10);
    glowX.set(px * 100);
    glowY.set(py * 100);
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
    glowX.set(50);
    glowY.set(50);
  };

  return (
    <motion.article
      className={`${className} veil-gsap-card`}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      whileHover={{ y: -6, scale: 1.015 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
      style={{
        position: "relative",
        overflow: "hidden",
        transformStyle: "preserve-3d",
        rotateX,
        rotateY,
        ...style,
      }}
    >
      <motion.div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: spotlight,
        }}
      />
      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 10, height: "100%" }}>
        {children}
      </div>
    </motion.article>
  );
}
