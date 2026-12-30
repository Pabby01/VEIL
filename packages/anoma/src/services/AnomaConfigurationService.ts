import type { SupportedChainConfig } from "@anomaorg/anoma-app-sdk";
import { ValidationError } from "@veil/shared";
import type { TransferBackendTransport } from "../transfers/transferService";

export interface ConfigurationCacheOptions {
  ttlMs?: number;
}

/**
 * Fetches and caches live Anoma chain configurations without hardcoding contract addresses.
 */
export class AnomaConfigurationService {
  private readonly backend: TransferBackendTransport;
  private readonly ttlMs: number;
  private cachedAt = 0;
  private cachedChains: SupportedChainConfig[] | null = null;

  constructor(backend: TransferBackendTransport, options?: ConfigurationCacheOptions) {
    this.backend = backend;
    this.ttlMs = options?.ttlMs ?? 60_000;
  }

  async getSupportedChains(forceRefresh = false): Promise<SupportedChainConfig[]> {
    const now = Date.now();
    if (!forceRefresh && this.cachedChains && now - this.cachedAt < this.ttlMs) {
      return this.cachedChains;
    }
    const chains = await this.backend.fetchSupportedChains();
    this.cachedChains = chains;
    this.cachedAt = now;
    return chains;
  }

  async getChainById(chainId: number, forceRefresh = false): Promise<SupportedChainConfig> {
    const chains = await this.getSupportedChains(forceRefresh);
    const match = chains.find((c) => c.chainId === chainId && c.enabled);
    if (!match) {
      throw new ValidationError(
        `Chain ID ${chainId} is not configured or enabled on the Anoma Transfer Backend`,
        {
          chainId,
          availableChainIds: chains.map((c) => c.chainId),
        }
      );
    }
    return match;
  }

  async getBscConfig(chainId: 56 | 97 = 56): Promise<SupportedChainConfig> {
    return this.getChainById(chainId);
  }

  clearCache(): void {
    this.cachedChains = null;
    this.cachedAt = 0;
  }
}
