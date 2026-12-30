import type { Parameters } from "@anomaorg/anoma-app-sdk";
import { bigIntReplacer } from "@anomaorg/anoma-app-sdk/primitives";
import {
  IdempotencyConflictError,
  ValidationError,
  assertTransactionTransition,
  sha256Hex,
  type TransactionLifecycleState,
} from "@veil/shared";
import type { TransferBackendTransport } from "../transfers/transferService";

export interface SubmissionRecord {
  idempotencyKey: string;
  payloadFingerprint: string;
  lifecycleState: TransactionLifecycleState;
  requestUuid?: string;
}

/**
 * Coordinates idempotent submission of prepared Anoma `Parameters` payloads,
 * guarding against double-submission and enforcing valid lifecycle transitions.
 */
export class TransferSubmissionService {
  private readonly backend: TransferBackendTransport;
  private readonly submissions = new Map<string, SubmissionRecord>();

  constructor(backend: TransferBackendTransport) {
    this.backend = backend;
  }

  computeParametersFingerprint(network: string, parameters: Parameters): string {
    return sha256Hex(JSON.stringify({ network, parameters }, bigIntReplacer));
  }

  async submit(input: {
    idempotencyKey: string;
    network: string;
    parameters: Parameters;
  }): Promise<SubmissionRecord> {
    if (!input.idempotencyKey.trim()) {
      throw new ValidationError("Idempotency key is required for transfer submission");
    }
    if (input.parameters.resources.length === 0) {
      throw new ValidationError("Cannot submit empty transaction parameters");
    }

    const fingerprint = this.computeParametersFingerprint(input.network, input.parameters);
    const existing = this.submissions.get(input.idempotencyKey);

    if (existing) {
      if (existing.payloadFingerprint !== fingerprint) {
        throw new IdempotencyConflictError(
          "Idempotency key already used with different transaction parameters"
        );
      }
      if (existing.requestUuid) {
        return existing;
      }
      throw new IdempotencyConflictError("Submission already in progress for this key");
    }

    let state: TransactionLifecycleState = "draft";
    state = assertTransactionTransition(state, "authorizing");
    state = assertTransactionTransition(state, "submitting");

    const pendingRecord: SubmissionRecord = {
      idempotencyKey: input.idempotencyKey,
      payloadFingerprint: fingerprint,
      lifecycleState: state,
    };
    this.submissions.set(input.idempotencyKey, pendingRecord);

    try {
      const { uuid } = await this.backend.submitTransfer(input.parameters, input.network);
      const provingState = assertTransactionTransition(state, "proving");
      const completedRecord: SubmissionRecord = {
        ...pendingRecord,
        lifecycleState: provingState,
        requestUuid: uuid,
      };
      this.submissions.set(input.idempotencyKey, completedRecord);
      return completedRecord;
    } catch (error) {
      this.submissions.delete(input.idempotencyKey);
      throw error;
    }
  }
}
