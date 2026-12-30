import type { EncryptedResource } from "@anomaorg/anoma-app-sdk";
import { normalizeHex } from "@anomaorg/anoma-app-sdk/primitives";
import type { Hex } from "viem";
import type { IndexerTransport } from "../resources/balanceService";
import {
  indexerAddKeysResponseSchema,
  indexerHealthResponseSchema,
  indexerResourcesResponseSchema,
  nullifyingTransactionsResponseSchema,
  type IndexerHealthResponse,
} from "./anomaSchemas";
import { AnomaHttpClient, HttpStatusError, type RequestOptions } from "./httpClient";

export interface HttpIndexerClientOptions {
  baseUrl: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Production HTTP client for the Anoma Galileo Indexer (`api_version: "v2"`).
 * Verified routes against `galileo.v2.prod.heliax.app`:
 *   - GET /health
 *   - POST /add_key
 *   - GET /tags/{discoveryPrivateKey}
 *   - POST /nullifying-transactions
 */
export class HttpIndexerClient implements IndexerTransport {
  private readonly http: AnomaHttpClient;

  constructor(options: HttpIndexerClientOptions) {
    this.http = new AnomaHttpClient({
      baseUrl: options.baseUrl,
      timeoutMs: options.timeoutMs,
      fetchImpl: options.fetchImpl,
    });
  }

  async health(options?: RequestOptions): Promise<IndexerHealthResponse> {
    return this.http.getJson("/health", indexerHealthResponseSchema, options);
  }

  async registerDiscoveryKey(
    input: { publicKeyHex: string; secretKeyHex: string },
    options?: RequestOptions
  ): Promise<void> {
    await this.http.postJson(
      "/add_key",
      JSON.stringify({
        public_key: input.publicKeyHex,
        secret_key: input.secretKeyHex,
      }),
      indexerAddKeysResponseSchema,
      // Key registration is idempotent on the indexer
      { ...options, retryable: false }
    );
  }

  async fetchEncryptedResources(
    discoveryPrivateKeyHex: string,
    options?: RequestOptions
  ): Promise<EncryptedResource[]> {
    try {
      const res = await this.http.getJson(
        `/tags/${encodeURIComponent(discoveryPrivateKeyHex)}`,
        indexerResourcesResponseSchema,
        options
      );
      return res.resources.flatMap((chainBucket) =>
        chainBucket.resources.map((item) => ({
          payload: item.resource_payload.blob as Hex,
          transactionHash: item.transaction_hash,
          transactionTimestamp: item.transaction_timestamp ?? 0,
          chainId: chainBucket.chain,
        }))
      );
    } catch (error) {
      if (
        error instanceof HttpStatusError &&
        (error.httpStatus === 404 || error.httpStatus === 401)
      ) {
        throw error;
      }
      throw error;
    }
  }

  async fetchSpentNullifiers(
    nullifierHexes: string[],
    options?: RequestOptions
  ): Promise<Set<string>> {
    if (nullifierHexes.length === 0) return new Set();

    const normalized = nullifierHexes.map((n) => `0x${normalizeHex(n)}`);
    const res = await this.http.postJson(
      "/nullifying-transactions",
      JSON.stringify({ nullifiers: normalized }),
      nullifyingTransactionsResponseSchema,
      options
    );

    const spent = new Set<string>();
    for (const contractEntry of res) {
      for (const n of contractEntry.nullifiers) {
        spent.add(normalizeHex(n.tag));
      }
    }
    return spent;
  }
}
