import { AnomaSdkError, ValidationError } from "@veil/shared";
import type {
  BackendTransactionStatus,
  TransferBackendTransport,
} from "../transfers/transferService";

export interface PollStatusOptions {
  maxAttempts?: number;
  intervalMs?: number;
  signal?: AbortSignal;
  onUpdate?: (status: BackendTransactionStatus) => void;
}

export class TransactionStatusService {
  private readonly backend: TransferBackendTransport;

  constructor(backend: TransferBackendTransport) {
    this.backend = backend;
  }

  async getStatus(uuid: string): Promise<BackendTransactionStatus> {
    if (!uuid.trim()) {
      throw new ValidationError("Transaction request UUID is required");
    }
    return this.backend.getTransactionStatus(uuid);
  }

  async waitForTerminalStatus(
    uuid: string,
    options?: PollStatusOptions
  ): Promise<BackendTransactionStatus> {
    const maxAttempts = options?.maxAttempts ?? 30;
    const intervalMs = options?.intervalMs ?? 2_000;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (options?.signal?.aborted) {
        throw new AnomaSdkError("Transaction status polling aborted");
      }

      const status = await this.getStatus(uuid);
      options?.onUpdate?.(status);

      if (
        status.state === "Submitted" ||
        status.state === "Failed" ||
        status.state === "Unprocessable"
      ) {
        return status;
      }

      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
      }
    }

    throw new AnomaSdkError(
      `Timed out waiting for transaction ${uuid} after ${maxAttempts} polls`,
      undefined,
      true
    );
  }
}
