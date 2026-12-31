/**
 * Formats an amount for display while optionally masking digits for privacy
 * in shoulder-surfing environments.
 */
export function formatMaskedAmount(
  amountDecimal: string,
  tokenSymbol: string,
  hidden: boolean
): string {
  if (hidden) {
    return `•••••• ${tokenSymbol}`;
  }
  const num = Number(amountDecimal);
  if (!Number.isFinite(num)) {
    return `${amountDecimal} ${tokenSymbol}`;
  }
  return `${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })} ${tokenSymbol}`;
}

/** Generates a 32-char URL-safe invitation token matching `INVITE_TOKEN_REGEX` (24-128 chars). */
export function generateInviteToken(prefix = "veil"): string {
  const cleanPrefix = prefix.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 12) || "veil";
  const entropy = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random()
    .toString(36)
    .slice(2)}`;
  const raw = `${cleanPrefix}_${entropy}`.replace(/[^A-Za-z0-9_-]/g, "_");
  return raw.length >= 28 ? raw.slice(0, 48) : raw.padEnd(28, "x");
}
