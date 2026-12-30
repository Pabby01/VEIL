import { describe, expect, it } from "vitest";
import {
  DEFAULT_RATE_LIMITS,
  InMemoryRateLimitStore,
  enforceRateLimit,
  executeIdempotent,
  prepareGroupInviteShare,
  requireAuthenticatedUser,
  type IdempotencyRepository,
} from "../src/index";
import type { IdempotencyRecord } from "@veil/shared";

describe("@veil/backend", () => {
  it("validates Bearer authentication headers", async () => {
    await expect(
      requireAuthenticatedUser(undefined, { verifyBearerToken: async () => null })
    ).rejects.toThrow();

    const ctx = await requireAuthenticatedUser("Bearer valid-token", {
      verifyBearerToken: async (t) => (t === "valid-token" ? { userId: "user-1" } : null),
    });
    expect(ctx.userId).toBe("user-1");
  });

  it("enforces rate limits per key", async () => {
    const store = new InMemoryRateLimitStore();
    for (let i = 0; i < DEFAULT_RATE_LIMITS.groupCreate.maxRequests; i++) {
      await enforceRateLimit(store, "u1:create", DEFAULT_RATE_LIMITS.groupCreate);
    }
    await expect(
      enforceRateLimit(store, "u1:create", DEFAULT_RATE_LIMITS.groupCreate)
    ).rejects.toThrow(/Too many requests/);
  });

  it("handles idempotent operations and detects payload conflicts", async () => {
    const records = new Map<string, IdempotencyRecord<unknown>>();
    const repo: IdempotencyRepository = {
      async get<T>(k: string) {
        return (records.get(k) as IdempotencyRecord<T> | undefined) ?? null;
      },
      async savePending(k, fingerprint) {
        records.set(k, { key: k, fingerprint, createdAt: Date.now(), status: "pending" });
      },
      async markCompleted(k, result) {
        const cur = records.get(k)!;
        records.set(k, { ...cur, status: "completed", result });
      },
    };

    let executions = 0;
    const first = await executeIdempotent(repo, "k1", { amount: "10" }, async () => {
      executions++;
      return { ok: true };
    });
    const replay = await executeIdempotent(repo, "k1", { amount: "10" }, async () => {
      executions++;
      return { ok: true };
    });

    expect(first).toEqual({ ok: true });
    expect(replay).toEqual({ ok: true });
    expect(executions).toBe(1);

    await expect(
      executeIdempotent(repo, "k1", { amount: "99" }, async () => ({ ok: true }))
    ).rejects.toThrow();
  });

  it("prepares hashed WhatsApp invite shares", () => {
    const share = prepareGroupInviteShare({
      groupName: "Hackathon Crew",
      rawToken: "veil_invite_token_1234567890abcdef",
      webBaseUrl: "https://veil.example.com",
    });
    expect(share.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(share.whatsappShareUrl).toContain("https://wa.me/?text=");
  });
});
