import { IdempotencyConflictError, ValidationError, sha256Hex } from "@veil/shared";
import {
  preparePaymentInputSchema,
  type FeeEstimate,
  type NetworkOperationalStatus,
  type PaymentGateway,
  type PaymentHistoryEntry,
  type PaymentPreparation,
  type PaymentStatusRecord,
  type PaymentSubmissionResult,
  type PreparePaymentInput,
} from "./types";

/**
 * Local development / UI workflow payment adapter.
 *
 * SECURITY & HONESTY INVARIANTS:
 * - Always reports `mode: "local_dev_simulation"` and `isAuthoritativeOnChain: false`.
 * - NEVER emits `status: "confirmed"` and NEVER fabricates an `onChainTxHash`.
 * - Used strictly when Anoma BSC Testnet infrastructure is unavailable.
 */
export class LocalDevPaymentGateway implements PaymentGateway {
  readonly mode = "local_dev_simulation" as const;

  private readonly submissions = new Map<
    string,
    { fingerprint: string; result: PaymentSubmissionResult }
  >();
  private readonly statuses = new Map<string, PaymentStatusRecord>();
  private readonly history: PaymentHistoryEntry[] = [];

  constructor(initialHistory: PaymentHistoryEntry[] = []) {
    this.history = initialHistory.map((item) => ({
      ...item,
      mode: this.mode,
      isAuthoritativeOnChain: false,
      onChainTxHash: undefined,
      status: item.status === "confirmed" ? "local_simulated" : item.status,
    }));
  }

  async getNetworkStatus(network: "bsc" | "bsc-testnet"): Promise<NetworkOperationalStatus> {
    return {
      network,
      chainId: network === "bsc" ? 56 : 97,
      operational: false,
      mode: this.mode,
      reason:
        network === "bsc-testnet"
          ? "BSC Testnet Anoma backend unavailable — running local simulation mode (no on-chain settlement)."
          : "BSC Mainnet locked — running local simulation mode (no on-chain settlement).",
    };
  }

  async getShieldedBalance(_network: "bsc" | "bsc-testnet", tokenSymbol: string) {
    return {
      amountDecimal: "0.00",
      tokenSymbol,
      isAuthoritative: false,
    };
  }

  async preparePayment(rawInput: PreparePaymentInput): Promise<PaymentPreparation> {
    const parsed = preparePaymentInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError("Invalid payment preparation input", {
        issues: parsed.error.issues,
      });
    }
    const input = parsed.data;
    const total = input.recipients.reduce((sum, r) => sum + Number(r.amountDecimal), 0);
    const totalAmountDecimal = total.toFixed(2).replace(/\.00$/, "");
    const fingerprint = sha256Hex(JSON.stringify(input));

    return {
      preparationId: `local_prep_${sha256Hex(input.idempotencyKey).slice(0, 16)}`,
      idempotencyKey: input.idempotencyKey,
      network: input.network,
      tokenSymbol: input.tokenSymbol,
      totalAmountDecimal,
      recipientCount: input.recipients.length,
      consumedResourceCount: 1,
      createdResourceCount: input.recipients.length + 1,
      mode: this.mode,
      isAuthoritativeOnChain: false,
      payloadFingerprint: fingerprint,
      preparedAt: new Date().toISOString(),
      opaquePayload: { input },
    };
  }

  async estimateFee(preparation: PaymentPreparation): Promise<FeeEstimate> {
    return {
      tokenSymbol: preparation.tokenSymbol,
      baseFee: "0.00",
      percentageFee: "0.00",
      totalEstimatedFee: "0.00",
      mode: this.mode,
      isAuthoritative: false,
    };
  }

  async submitPayment(preparation: PaymentPreparation): Promise<PaymentSubmissionResult> {
    const existing = this.submissions.get(preparation.idempotencyKey);
    if (existing) {
      if (existing.fingerprint !== preparation.payloadFingerprint) {
        throw new IdempotencyConflictError(
          "Idempotency key already used for a different payment payload"
        );
      }
      return existing.result;
    }

    const requestId = `local_sim_${sha256Hex(preparation.idempotencyKey).slice(0, 20)}`;
    const now = new Date().toISOString();
    const result: PaymentSubmissionResult = {
      requestId,
      idempotencyKey: preparation.idempotencyKey,
      status: "local_simulated",
      mode: this.mode,
      isAuthoritativeOnChain: false,
      submittedAt: now,
      disclaimer:
        "Local simulation only. Not submitted to Anoma Transfer Backend or confirmed on BNB Smart Chain.",
    };

    this.submissions.set(preparation.idempotencyKey, {
      fingerprint: preparation.payloadFingerprint,
      result,
    });
    this.statuses.set(requestId, {
      requestId,
      status: "local_simulated",
      mode: this.mode,
      isAuthoritativeOnChain: false,
      updatedAt: now,
    });
    this.history.unshift({
      id: requestId,
      title: `Local Sim · ${preparation.recipientCount} recipient${preparation.recipientCount > 1 ? "s" : ""}`,
      subtitle: "Local workflow test · Not broadcast on-chain",
      direction: "sent",
      amountDecimal: preparation.totalAmountDecimal,
      tokenSymbol: preparation.tokenSymbol,
      status: "local_simulated",
      mode: this.mode,
      isAuthoritativeOnChain: false,
      requestId,
      createdAt: now,
    });

    return result;
  }

  async getPaymentStatus(requestId: string): Promise<PaymentStatusRecord> {
    const found = this.statuses.get(requestId);
    if (!found) {
      throw new ValidationError(`Unknown local simulation requestId: ${requestId}`);
    }
    return found;
  }

  async getPaymentHistory(): Promise<PaymentHistoryEntry[]> {
    return [...this.history];
  }
}
