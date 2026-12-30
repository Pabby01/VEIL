import { describe, expect, it } from "vitest";
import {
  buildInvitationUrl,
  buildWhatsAppContributionShareUrl,
  buildWhatsAppInviteShareUrl,
  createLogger,
  hashInvitationToken,
  parseAndValidateVeilDeepLink,
  parseMobileEnv,
  parseServerEnv,
  redactSensitiveValue,
  assertTransactionTransition,
} from "../src/index";

describe("@veil/shared", () => {
  it("redacts sensitive keys and 32-byte hex values in logs", () => {
    const redacted = redactSensitiveValue({
      privateKey: "0x1234",
      seed: "super-secret",
      nested: {
        authorization: "Bearer secret-jwt",
        noteHex: "0x" + "ab".repeat(32),
      },
      safeGroupId: "group-1",
    }) as Record<string, unknown>;

    expect(redacted.privateKey).toBe("[REDACTED]");
    expect(redacted.seed).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).authorization).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).noteHex).toBe("0x[REDACTED_32B]");
    expect(redacted.safeGroupId).toBe("group-1");

    const entries: unknown[] = [];
    const logger = createLogger("test", (e) => entries.push(e));
    logger.info("checked key", { nk: "secret" });
    expect(entries).toHaveLength(1);
  });

  it("validates environment schemas strictly", () => {
    const mobile = parseMobileEnv({
      EXPO_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      EXPO_PUBLIC_SUPABASE_ANON_KEY: "a".repeat(32),
      EXPO_PUBLIC_BSC_CHAIN_ID: "97",
    });
    expect(mobile.EXPO_PUBLIC_BSC_CHAIN_ID).toBe(97);

    expect(() =>
      parseServerEnv({
        VEIL_WEB_BASE_URL: "not-a-url",
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "short",
        BSC_CHAIN_ID: "1",
      })
    ).toThrow();
  });

  it("builds and validates WhatsApp invitation links and rejects malicious deep links", () => {
    const rawToken = "veil_invite_token_1234567890abcdef";
    const tokenHash = hashInvitationToken(rawToken);
    expect(tokenHash).toMatch(/^[a-f0-9]{64}$/);

    const inviteUrl = buildInvitationUrl({
      webBaseUrl: "https://veil.example.com",
      token: rawToken,
    });
    expect(inviteUrl).toBe(`https://veil.example.com/invite/${rawToken}`);

    const waInvite = buildWhatsAppInviteShareUrl({
      groupName: "Tokyo Trip",
      inviteUrl,
      inviterDisplayName: "Alice",
    });
    expect(waInvite).toContain("https://wa.me/?text=");
    expect(decodeURIComponent(waInvite)).toContain(inviteUrl);

    const waReq = buildWhatsAppContributionShareUrl({
      groupName: "Tokyo Trip",
      amount: "25.5",
      tokenSymbol: "USDC",
      deepLinkUrl: "veil://contribute?groupId=11111111-1111-4111-8111-111111111111",
    });
    expect(decodeURIComponent(waReq)).toContain("25.5 USDC");

    const parsed = parseAndValidateVeilDeepLink(inviteUrl, {
      allowedScheme: "veil",
      allowedWebHost: "veil.example.com",
    });
    expect(parsed).toEqual({ type: "invite", token: rawToken });

    expect(() =>
      parseAndValidateVeilDeepLink("https://evil.attacker.com/invite/abc", {
        allowedScheme: "veil",
        allowedWebHost: "veil.example.com",
      })
    ).toThrow();

    expect(() =>
      parseAndValidateVeilDeepLink("javascript:alert(1)", {
        allowedScheme: "veil",
        allowedWebHost: "veil.example.com",
      })
    ).toThrow();
  });

  it("enforces valid transaction lifecycle transitions", () => {
    expect(assertTransactionTransition("draft", "authorizing")).toBe("authorizing");
    expect(() => assertTransactionTransition("confirmed", "draft")).toThrow();
  });
});
