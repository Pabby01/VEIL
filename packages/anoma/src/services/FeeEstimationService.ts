import type { FeeRequest, FeeResponse, Parameters } from "@anomaorg/anoma-app-sdk";
import { ValidationError } from "@veil/shared";
import type { HttpTransferBackendClient } from "../transport/TransferBackendClient";

export class FeeEstimationService {
  private readonly backend: HttpTransferBackendClient;

  constructor(backend: HttpTransferBackendClient) {
    this.backend = backend;
  }

  async estimateTransferFee(input: {
    network: string;
    feeTokenSymbolOrAddress: string;
    transaction: Parameters;
  }): Promise<FeeResponse> {
    if (!input.network.trim()) {
      throw new ValidationError("Network identifier is required for fee estimation");
    }
    if (!input.feeTokenSymbolOrAddress.trim()) {
      throw new ValidationError("Fee token is required for fee estimation");
    }
    if (input.transaction.resources.length === 0) {
      throw new ValidationError("Transaction must contain at least one resource");
    }

    const request: FeeRequest = {
      feeToken: input.feeTokenSymbolOrAddress,
      transaction: input.transaction,
    };
    return this.backend.estimateFee(input.network, request);
  }
}
