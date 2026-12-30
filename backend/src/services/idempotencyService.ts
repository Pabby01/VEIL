import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";
import { IdempotencyConflictError, type IdempotencyRecord } from "@veil/shared";

export interface IdempotencyRepository {
  get<T>(scopedKey: string): Promise<IdempotencyRecord<T> | null>;
  savePending(scopedKey: string, fingerprint: string, ttlMs: number): Promise<void>;
  markCompleted<T>(scopedKey: string, result: T): Promise<void>;
}

export function computeRequestFingerprint(payload: unknown): string {
  return bytesToHex(sha256(utf8ToBytes(JSON.stringify(payload))));
}

/** Ensures non-idempotent mutations (invite creation, settlement drafts) run at most once. */
export async function executeIdempotent<T>(
  repo: IdempotencyRepository,
  scopedKey: string,
  payload: unknown,
  fn: () => Promise<T>,
  ttlMs = 300_000
): Promise<T> {
  const fingerprint = computeRequestFingerprint(payload);
  const existing = await repo.get<T>(scopedKey);

  if (existing) {
    if (existing.fingerprint !== fingerprint) {
      throw new IdempotencyConflictError();
    }
    if (existing.status === "completed" && existing.result !== undefined) {
      return existing.result;
    }
    throw new IdempotencyConflictError("Idempotent operation is currently in progress");
  }

  await repo.savePending(scopedKey, fingerprint, ttlMs);
  const result = await fn();
  await repo.markCompleted(scopedKey, result);
  return result;
}
