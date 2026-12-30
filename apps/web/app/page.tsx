import { veilBrand, veilColors, veilRadii, veilSpacing } from "@veil/ui";

export default function HomePage() {
  return (
    <main
      style={{
        maxWidth: 680,
        margin: "0 auto",
        padding: `${veilSpacing.xxxl}px ${veilSpacing.lg}px`,
      }}
    >
      <div
        style={{
          backgroundColor: veilColors.surface,
          border: `1px solid ${veilColors.border}`,
          borderRadius: veilRadii.xl,
          padding: veilSpacing.xxl,
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.12em",
            color: veilColors.accent,
          }}
        >
          {veilBrand.name} · ANOMAPAY
        </p>
        <h1 style={{ margin: "12px 0 8px", fontSize: 32, lineHeight: 1.2 }}>
          {veilBrand.tagline}
        </h1>
        <p style={{ margin: 0, color: veilColors.textSecondary, lineHeight: 1.6 }}>
          VEIL enables private group contributions, bill splitting, and shielded multi-recipient
          settlements on BNB Smart Chain—shared effortlessly via WhatsApp.
        </p>
      </div>
    </main>
  );
}
