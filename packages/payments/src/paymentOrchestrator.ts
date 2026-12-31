import { toVeilError, type VeilError } from "@veil/shared";
import type {
  FeeEstimate,
  PaymentGateway,
  PaymentPreparation,
  PaymentSubmissionResult,
  PreparePaymentInput,
} from "./types";

export interface PreparedPaymentSummary {
  preparation: PaymentPreparation;
  fee: FeeEstimate;
}

export async function preparePaymentWithFee(
  gateway: PaymentGateway,
  input: PreparePaymentInput
): Promise<PreparedPaymentSummary> {
  const preparation = await gateway.preparePayment(input);
  const fee = await gateway.estimateFee(preparation);
  return { preparation, fee };
}

export async function executePreparedPayment(
  gateway: PaymentGateway,
  preparation: PaymentPreparation
): Promise<PaymentSubmissionResult> {
  return gateway.submitPayment(preparation);
}

export function formatPaymentError(error: unknown): VeilError {
  return toVeilError(error, "Unable to process payment request");
}
