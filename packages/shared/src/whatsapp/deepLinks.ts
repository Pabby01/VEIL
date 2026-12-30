import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";
import { z } from "zod";
import { DeepLinkError, ValidationError } from "../errors/VeilError";

const INVITE_TOKEN_REGEX = /^[A-Za-z0-9_-]{24,128}$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const inviteLinkInputSchema = z.object({
  webBaseUrl: z.string().url(),
  token: z.string().regex(INVITE_TOKEN_REGEX, "Invalid invitation token format"),
});

export const shareInviteInputSchema = z.object({
  groupName: z.string().trim().min(1).max(80),
  inviteUrl: z.string().url(),
  inviterDisplayName: z.string().trim().min(1).max(60).optional(),
});

export const shareContributionRequestInputSchema = z.object({
  groupName: z.string().trim().min(1).max(80),
  amount: z.string().trim().regex(/^(?:0|[1-9]\d*)(?:\.\d{1,18})?$/),
  tokenSymbol: z.string().trim().min(2).max(12),
  deepLinkUrl: z.string().url(),
  dueAtIso: z.string().datetime().optional(),
});

export type VeilDeepLinkAction =
  | { type: "invite"; token: string }
  | { type: "contribute"; groupId: string; requestId?: string }
  | { type: "group"; groupId: string };

/** Hashes a raw invitation token with SHA-256 before storing/looking up in Postgres. */
export function hashInvitationToken(rawToken: string): string {
  if (!INVITE_TOKEN_REGEX.test(rawToken)) {
    throw new ValidationError("Invitation token does not meet security format requirements");
  }
  return bytesToHex(sha256(utf8ToBytes(rawToken)));
}

/** Builds a web-safe universal invitation URL (works for Web preview + app deep link). */
export function buildInvitationUrl(input: z.infer<typeof inviteLinkInputSchema>): string {
  const parsed = inviteLinkInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Invalid invitation URL input", {
      issues: parsed.error.issues,
    });
  }
  const base = new URL(parsed.data.webBaseUrl);
  base.pathname = `/invite/${encodeURIComponent(parsed.data.token)}`;
  base.search = "";
  base.hash = "";
  return base.toString();
}

/** Builds a custom-scheme VEIL deep link for mobile navigation. */
export function buildVeilNativeInviteUrl(scheme: string, token: string): string {
  if (!/^[a-z][a-z0-9+.-]{1,20}$/.test(scheme)) {
    throw new ValidationError("Invalid URL scheme");
  }
  if (!INVITE_TOKEN_REGEX.test(token)) {
    throw new ValidationError("Invalid invitation token format");
  }
  return `${scheme}://invite?token=${encodeURIComponent(token)}`;
}

/** Builds a sanitized WhatsApp share URL (`https://wa.me/?text=...`) for a group invite. */
export function buildWhatsAppInviteShareUrl(
  input: z.infer<typeof shareInviteInputSchema>
): string {
  const parsed = shareInviteInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Invalid WhatsApp invite share payload", {
      issues: parsed.error.issues,
    });
  }
  const { groupName, inviteUrl, inviterDisplayName } = parsed.data;
  const senderPrefix = inviterDisplayName ? `${inviterDisplayName} invited you` : "You are invited";
  const text = `${senderPrefix} to join "${groupName}" on VEIL — Private money. Shared experiences.\n\nJoin privately: ${inviteUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * Builds a WhatsApp share URL for a group contribution request.
 * Never embeds wallet keys, Pay Addresses, or individual member balances.
 */
export function buildWhatsAppContributionShareUrl(
  input: z.infer<typeof shareContributionRequestInputSchema>
): string {
  const parsed = shareContributionRequestInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Invalid WhatsApp contribution share payload", {
      issues: parsed.error.issues,
    });
  }
  const { groupName, amount, tokenSymbol, deepLinkUrl, dueAtIso } = parsed.data;
  const dueLine = dueAtIso ? `\nDue: ${dueAtIso.slice(0, 10)}` : "";
  const text = `VEIL Contribution Request · ${groupName}\nRequested amount: ${amount} ${tokenSymbol}${dueLine}\n\nRespond privately in VEIL: ${deepLinkUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * Strictly parses and validates an incoming VEIL deep link (custom scheme or HTTPS universal link).
 * Rejects unknown hosts, unexpected query params, and malformed tokens/UUIDs.
 */
export function parseAndValidateVeilDeepLink(
  rawUrl: string,
  options: { allowedScheme: string; allowedWebHost: string }
): VeilDeepLinkAction {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new DeepLinkError("Malformed deep link URL");
  }

  const protocol = url.protocol.replace(/:$/, "").toLowerCase();
  const isCustomScheme = protocol === options.allowedScheme.toLowerCase();
  const isHttpsLink = protocol === "https" && url.host.toLowerCase() === options.allowedWebHost.toLowerCase();

  if (!isCustomScheme && !isHttpsLink) {
    throw new DeepLinkError("Untrusted deep link scheme or host", {
      protocol,
      host: url.host,
    });
  }

  // Custom scheme: veil://invite?token=... or veil://contribute?groupId=...&requestId=...
  const actionName = isCustomScheme
    ? url.host.toLowerCase()
    : url.pathname.replace(/^\/+/, "").split("/")[0]?.toLowerCase();

  if (actionName === "invite") {
    const token = isCustomScheme
      ? url.searchParams.get("token")
      : url.pathname.replace(/^\/+/, "").split("/")[1] ?? url.searchParams.get("token");

    if (!token || !INVITE_TOKEN_REGEX.test(token)) {
      throw new DeepLinkError("Invalid or missing invitation token");
    }
    return { type: "invite", token };
  }

  if (actionName === "contribute") {
    const groupId = url.searchParams.get("groupId");
    const requestId = url.searchParams.get("requestId") ?? undefined;
    if (!groupId || !UUID_REGEX.test(groupId)) {
      throw new DeepLinkError("Invalid or missing groupId");
    }
    if (requestId && !UUID_REGEX.test(requestId)) {
      throw new DeepLinkError("Invalid requestId");
    }
    return { type: "contribute", groupId, requestId };
  }

  if (actionName === "group") {
    const groupId = isCustomScheme
      ? url.searchParams.get("groupId")
      : url.pathname.replace(/^\/+/, "").split("/")[1] ?? url.searchParams.get("groupId");
    if (!groupId || !UUID_REGEX.test(groupId)) {
      throw new DeepLinkError("Invalid or missing groupId");
    }
    return { type: "group", groupId };
  }

  throw new DeepLinkError("Unsupported deep link action", { actionName });
}

export const redeemInvitationInputSchema = z.object({
  token: z.string().regex(INVITE_TOKEN_REGEX, "Invalid invitation token"),
});

export type RedeemInvitationInput = z.infer<typeof redeemInvitationInputSchema>;
