import { z } from "zod";

export const paymentModeSchema = z.enum(["anoma_live", "local_dev_simulation"]);
export type PaymentMode = z.infer<typeof paymentModeSchema>;

export const paymentStatusValueSchema = z.enum([
  "prepared",
  "submitting",
  "pending_proof",
  "submitted",
  "confirmed",
  "failed",
  "local_simulated",
]);
export type PaymentStatusValue = z.infer<typeof paymentStatusValueSchema>;

export const paymentRecipientSchema = z.object({
  payAddress: z.string().trim().min(10, "Recipient Pay Address is required"),
  amountDecimal: z
    .string()
    .trim()
    .regex(/^(?:0|[1-9]\d*)(?:\.\d{1,18})?$/, "Invalid decimal amount")
    .refine((v) => Number(v) > 0, "Amount must be greater than zero"),
  label: z.string().trim().max(80).optional(),
});
export type PaymentRecipientInput = z.infer<typeof paymentRecipientSchema>;

export const preparePaymentInputSchema = z.object({
  network: z.enum(["bsc", "bsc-testnet"]),
  tokenSymbol: z.string().trim().toUpperCase().min(2).max(12),
  recipients: z.array(paymentRecipientSchema).min(1).max(20),
  groupId: z.string().uuid().optional(),
  requestId: z.string().uuid().optional(),
  note: z.string().trim().max(140).optional(),
  idempotencyKey: z.string().trim().min(8).max(128),
});
export type PreparePaymentInput = z.infer<typeof preparePaymentInputSchema>;

export interface FeeEstimate {
  tokenSymbol: string;
  baseFee: string;
  percentageFee: string;
  totalEstimatedFee: string;
  mode: PaymentMode;
  isAuthoritative: boolean;
}

export interface PaymentPreparation {
  preparationId: string;
  idempotencyKey: string;
  network: "bsc" | "bsc-testnet";
  tokenSymbol: string;
  totalAmountDecimal: string;
  recipientCount: number;
  consumedResourceCount: number;
  createdResourceCount: number;
  mode: PaymentMode;
  isAuthoritativeOnChain: boolean;
  payloadFingerprint: string;
  preparedAt: string;
  /** Opaque adapter payload — UI must never inspect Anoma SDK internals. */
  opaquePayload: unknown;
}

export interface PaymentSubmissionResult {
  requestId: string;
  idempotencyKey: string;
  status: PaymentStatusValue;
  mode: PaymentMode;
  isAuthoritativeOnChain: boolean;
  submittedAt: string;
  disclaimer?: string;
}

export interface PaymentStatusRecord {
  requestId: string;
  status: PaymentStatusValue;
  mode: PaymentMode;
  isAuthoritativeOnChain: boolean;
  onChainTxHash?: string;
  errorMessage?: string;
  updatedAt: string;
}

export interface PaymentHistoryEntry {
  id: string;
  title: string;
  subtitle: string;
  direction: "sent" | "received" | "deposit" | "withdrawal";
  amountDecimal: string;
  tokenSymbol: string;
  status: PaymentStatusValue;
  mode: PaymentMode;
  isAuthoritativeOnChain: boolean;
  groupId?: string;
  groupName?: string;
  requestId?: string;
  onChainTxHash?: string;
  createdAt: string;
}

export interface NetworkOperationalStatus {
  network: "bsc" | "bsc-testnet";
  chainId: 56 | 97;
  operational: boolean;
  mode: PaymentMode;
  reason: string;
}

/**
 * Clean UI-facing payment abstraction.
 * Screens depend exclusively on this interface, never on Anoma SDK internals.
 */
export interface PaymentGateway {
  readonly mode: PaymentMode;
  getNetworkStatus(network: "bsc" | "bsc-testnet"): Promise<NetworkOperationalStatus>;
  getShieldedBalance(network: "bsc" | "bsc-testnet", tokenSymbol: string): Promise<{
    amountDecimal: string;
    tokenSymbol: string;
    isAuthoritative: boolean;
  }>;
  preparePayment(input: PreparePaymentInput): Promise<PaymentPreparation>;
  estimateFee(preparation: PaymentPreparation): Promise<FeeEstimate>;
  submitPayment(preparation: PaymentPreparation): Promise<PaymentSubmissionResult>;
  getPaymentStatus(requestId: string): Promise<PaymentStatusRecord>;
  getPaymentHistory(): Promise<PaymentHistoryEntry[]>;
}
