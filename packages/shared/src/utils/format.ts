export interface CurrencyDisplayMeta {
  glyph: string;
  name: string;
}

export function getCurrencyMeta(tokenSymbol: string): CurrencyDisplayMeta {
  const upper = tokenSymbol.trim().toUpperCase();
  if (upper === "USDT") return { glyph: "₮", name: "USDT" };
  if (upper === "USDC" || upper === "USD") return { glyph: "$", name: upper };
  if (upper === "BNB") return { glyph: "◈", name: "BNB" };
  return { glyph: upper.slice(0, 1) || "$", name: upper };
}

/**
 * Formats an amount for display while optionally masking digits for privacy
 * in shoulder-surfing environments. Uses a clean currency symbol prefix.
 */
export function formatMaskedAmount(
  amountDecimal: string,
  tokenSymbol: string,
  hidden: boolean
): string {
  const { glyph } = getCurrencyMeta(tokenSymbol);
  if (hidden) {
    return `${glyph} ••••••`;
  }
  const num = Number(amountDecimal);
  if (!Number.isFinite(num)) {
    return `${glyph}${amountDecimal}`;
  }
  return `${glyph}${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })}`;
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
