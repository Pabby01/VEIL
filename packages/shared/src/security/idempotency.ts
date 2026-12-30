import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";

export type TransactionLifecycleState =
  | "draft"
  | "authorizing"
  | "submitting"
  | "proving"
  | "submitted"
  | "confirmed"
  | "failed";

const ALLOWED_TRANSITIONS: Record<TransactionLifecycleState, readonly TransactionLifecycleState[]> = {
  draft: ["authorizing", "failed"],
  authorizing: ["submitting", "failed"],
  submitting: ["proving", "submitted", "failed"],
  proving: ["submitted", "confirmed", "failed"],
  submitted: ["confirmed", "failed"],
  confirmed: [],
  failed: [],
};

export function canTransitionTransactionState(
  from: TransactionLifecycleState,
  to: TransactionLifecycleState
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertTransactionTransition(
  from: TransactionLifecycleState,
  to: TransactionLifecycleState
): TransactionLifecycleState {
  if (!canTransitionTransactionState(from, to)) {
    throw new Error(`Invalid transaction lifecycle transition: ${from} -> ${to}`);
  }
  return to;
}

export function sha256Hex(input: string): string {
  return bytesToHex(sha256(utf8ToBytes(input)));
}

export interface IdempotencyRecord<TResult> {
  key: string;
  fingerprint: string;
  createdAt: number;
  status: "pending" | "completed";
  result?: TResult;
}
