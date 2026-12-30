import type {
  FeeRequest,
  FeeResponse,
  Parameters,
  SupportedChainConfig,
  UUID,
} from "@anomaorg/anoma-app-sdk";
import { bigIntReplacer } from "@anomaorg/anoma-app-sdk/primitives";
import type {
  BackendTransactionState,
  BackendTransactionStatus,
  TransferBackendTransport,
} from "../transfers/transferService";
import {
  backendHealthResponseSchema,
  configurationAllResponseSchema,
  feeResponseSchema,
  mapNetworkConfigurationToSupportedChain,
  sendTransactionResponseSchema,
  serializeParametersForBackend,
  tokenPricesResponseSchema,
  transactionResultResponseSchema,
  type BackendHealthResponse,
  type NetworkConfigurationItem,
  type TokenPricesResponse,
} from "./anomaSchemas";
import { AnomaHttpClient, type RequestOptions } from "./httpClient";

export interface HttpTransferBackendClientOptions {
  baseUrl: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  /** Default false (v2 live backend uses root paths like /configuration/all). */
  useLegacyV1Prefix?: boolean;
}

function mapBackendState(status: string): BackendTransactionState {
  switch (status) {
    case "pending":
    case "New":
      return "New";
    case "validating":
    case "proofGeneration":
    case "Proving":
      return "Proving";
    case "Proven":
      return "Proven";
    case "broadcast":
    case "completed":
    case "Submitted":
      return "Submitted";
    case "failed":
    case "Failed":
      return "Failed";
    case "Unprocessable":
      return "Unprocessable";
    default:
      return "New";
  }
}

/**
 * Production HTTP client for the AnomaPay Transfer Backend (`api_version: "v2"`).
 * Verified routes against `pay.v2.prod.heliax.app`:
 *   - GET /health
 *   - GET /configuration/all
 *   - GET /tokens/prices?tokens=...
 *   - POST /transactions/{network}
 *   - POST /transactions/{network}/estimate-fee
 *   - GET /transactions/{uuid}
 */
export class HttpTransferBackendClient implements TransferBackendTransport {
  private readonly http: AnomaHttpClient;
  private readonly prefix: string;

  constructor(options: HttpTransferBackendClientOptions) {
    this.http = new AnomaHttpClient({
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs,
      fetchImpl: options.fetchImpl,
    });
    this.prefix = options.useLegacyV1Prefix ? "/api/v1" : "";
  }

  async health(options?: RequestOptions): Promise<BackendHealthResponse> {
    return this.http.getJson(
      `${this.prefix}/health`,
      backendHealthResponseSchema,
      options
    );
  }

  async fetchRawConfigurations(
    options?: RequestOptions
  ): Promise<NetworkConfigurationItem[]> {
    const res = await this.http.getJson(
      `${this.prefix}/configuration/all`,
      configurationAllResponseSchema,
      options
    );
    return res.configurations;
  }

  async fetchSupportedChains(
    options?: RequestOptions
  ): Promise<SupportedChainConfig[]> {
    const raw = await this.fetchRawConfigurations(options);
    return raw.filter((c) => c.enabled).map(mapNetworkConfigurationToSupportedChain);
  }

  async fetchTokenPrices(
    tokens: string[],
    options?: RequestOptions
  ): Promise<TokenPricesResponse> {
    const query = encodeURIComponent(tokens.join(","));
    return this.http.getJson(
      `${this.prefix}/tokens/prices?tokens=${query}`,
      tokenPricesResponseSchema,
      options
    );
  }

  async estimateFee(
    network: string,
    request: FeeRequest,
    options?: RequestOptions
  ): Promise<FeeResponse> {
    const payload = JSON.stringify(
      {
        feeToken: request.feeToken,
        transaction: JSON.parse(serializeParametersForBackend(request.transaction)),
      },
      bigIntReplacer
    );
    return this.http.postJson(
      `${this.prefix}/transactions/${encodeURIComponent(network)}/estimate-fee`,
      payload,
      feeResponseSchema,
      options
    );
  }

  async submitTransfer(
    parameters: Parameters,
    network = "bsc",
    options?: RequestOptions
  ): Promise<{ uuid: string }> {
    const res = await this.http.postJson(
      `${this.prefix}/transactions/${encodeURIComponent(network)}`,
      serializeParametersForBackend(parameters),
      sendTransactionResponseSchema,
      { ...options, retryable: false }
    );
    return { uuid: res.requestId };
  }

  async getTransactionStatus(
    uuid: string,
    options?: RequestOptions
  ): Promise<BackendTransactionStatus> {
    const res = await this.http.getJson(
      `${this.prefix}/transactions/${encodeURIComponent(uuid as UUID)}`,
      transactionResultResponseSchema,
      options
    );
    return {
      uuid: res.requestId,
      state: mapBackendState(res.status),
      onChainTxHash: res.transactionHash ?? undefined,
      errorMessage: res.error ?? undefined,
    };
  }
}
