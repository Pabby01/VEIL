"use client";

import { animate, useInView, useMotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export function AnimatedNumber({
  from = 0,
  to,
  duration = 1.15,
  prefix = "",
  suffix = "",
  padZero = 0,
  className,
  style,
}: {
  from?: number;
  to: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  padZero?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const mv = useMotionValue(from);
  const [display, setDisplay] = useState(
    padZero > 0 ? String(Math.round(from)).padStart(padZero, "0") : String(Math.round(from))
  );

  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(padZero > 0 ? String(Math.round(to)).padStart(padZero, "0") : String(Math.round(to)));
      return;
    }

    const controls = animate(mv, to, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        const rounded = Math.round(latest);
        setDisplay(padZero > 0 ? String(rounded).padStart(padZero, "0") : String(rounded));
      },
    });
    return () => controls.stop();
  }, [duration, inView, mv, padZero, to]);

  return (
    <span
      ref={ref}
      className={className}
      style={{ fontVariantNumeric: "tabular-nums", ...style }}
    >
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
