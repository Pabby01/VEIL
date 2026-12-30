import { buildVeilNativeInviteUrl, redeemInvitationInputSchema } from "@veil/shared";
import { veilBrand, veilColors, veilRadii, veilSpacing } from "@veil/ui";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const parsed = redeemInvitationInputSchema.safeParse({ token });
  const nativeInviteUrl = parsed.success
    ? buildVeilNativeInviteUrl("veil", parsed.data.token)
    : null;

  return (
    <main
      style={{
        maxWidth: 520,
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
          {veilBrand.name} INVITATION
        </p>
        <h1 style={{ margin: "12px 0 8px", fontSize: 24 }}>
          {parsed.success ? "You're invited to a private payment group" : "Invalid invitation link"}
        </h1>
        <p style={{ margin: "0 0 24px", color: veilColors.textSecondary, lineHeight: 1.6 }}>
          {parsed.success
            ? "Open this link in the VEIL mobile app to verify membership and contribute privately via AnomaPay."
            : "This invitation token failed validation. Request a fresh WhatsApp invite from your group admin."}
        </p>
        {nativeInviteUrl ? (
          <a
            href={nativeInviteUrl}
            style={{
              display: "inline-block",
              backgroundColor: veilColors.accent,
              color: veilColors.textInverse,
              padding: "12px 20px",
              borderRadius: veilRadii.md,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Open in VEIL App
          </a>
        ) : null}
      </div>
    </main>
  );
}
