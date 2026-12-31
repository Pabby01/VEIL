import "./post.css";
import "./fonts-local.css";
/* eslint-disable */
import VantaHero from "@/components/originkit/ui/hero-90/vanta-hero-content";

export default function VantaHeroSection() {
  return (
    <div style={{ height: "clamp(640px, calc(100dvh - 72px), 840px)", width: "100%" }}>
      <VantaHero />
    </div>
  );
}
