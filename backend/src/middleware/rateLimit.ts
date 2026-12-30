import { RateLimitError } from "@veil/shared";

export interface RateLimitPolicy {
  windowMs: number;
  maxRequests: number;
}

export const DEFAULT_RATE_LIMITS = {
  inviteRedeem: { windowMs: 60_000, maxRequests: 10 },
  attestationSubmit: { windowMs: 60_000, maxRequests: 20 },
  groupCreate: { windowMs: 60_000, maxRequests: 5 },
} as const satisfies Record<string, RateLimitPolicy>;

/**
 * Sliding-window rate limiter interface. Production deployments should back this
 * with Redis/Upstash or Postgres/Supabase rate-limit counters across Edge nodes.
 */
export interface RateLimitStore {
  consume(key: string, policy: RateLimitPolicy): Promise<{ allowed: boolean; retryAfterSec: number }>;
}

export class InMemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, number[]>();

  async consume(
    key: string,
    policy: RateLimitPolicy
  ): Promise<{ allowed: boolean; retryAfterSec: number }> {
    const now = Date.now();
    const cutoff = now - policy.windowMs;
    const recent = (this.buckets.get(key) ?? []).filter((ts) => ts > cutoff);

    if (recent.length >= policy.maxRequests) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + policy.windowMs - now) / 1000));
      this.buckets.set(key, recent);
      return { allowed: false, retryAfterSec };
    }

    recent.push(now);
    this.buckets.set(key, recent);
    return { allowed: true, retryAfterSec: 0 };
  }
}

export async function enforceRateLimit(
  store: RateLimitStore,
  key: string,
  policy: RateLimitPolicy
): Promise<void> {
  const result = await store.consume(key, policy);
  if (!result.allowed) {
    throw new RateLimitError("Too many requests", result.retryAfterSec);
  }
}
