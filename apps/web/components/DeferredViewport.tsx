"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function DeferredViewport({
  children,
  minHeight,
  className,
  style,
  rootMargin = "450px 0px",
}: {
  children: ReactNode;
  minHeight?: number | string;
  className?: string;
  style?: React.CSSProperties;
  rootMargin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || mounted) return;
    if (typeof IntersectionObserver !== "function") {
      setMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mounted, rootMargin]);

  return (
    <div ref={ref} className={className} style={{ minHeight, ...style }}>
      {mounted ? children : null}
    </div>
  );
}
