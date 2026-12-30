import { describe, expect, it } from "vitest";
import {
  AnomaConfigurationService,
  HttpIndexerClient,
  HttpTransferBackendClient,
} from "../../src/index";

const RUN_LIVE = process.env.VEIL_RUN_LIVE_TESTS === "1";

describe.skipIf(!RUN_LIVE)("Live Infrastructure Verification (Read-Only)", () => {
  const backendUrl =
    process.env.ANOMA_TRANSFER_BACKEND_URL || "https://pay.v2.prod.heliax.app";
  const indexerUrl =
    process.env.ANOMA_INDEXER_URL || "https://galileo.v2.prod.heliax.app";

  it("validates live AnomaPay v2 backend /health and /configuration/all (including BSC 56)", async () => {
    const backend = new HttpTransferBackendClient({ baseUrl: backendUrl });
    const health = await backend.health();
    expect(health.status).toBe("ok");
    expect(health.api_version).toBe("v2");

    const configService = new AnomaConfigurationService(backend);
    const bsc = await configService.getBscConfig(56);
    expect(bsc.chainId).toBe(56);
    expect(bsc.testnet).toBe(false);
    expect(bsc.tokens.some((t) => t.symbol === "USDC")).toBe(true);
  });

  it("validates live Galileo v2 indexer /health and /nullifying-transactions", async () => {
    const indexer = new HttpIndexerClient({ baseUrl: indexerUrl });
    const health = await indexer.health();
    expect(health.status).toBe("ok");
    expect(health.api_version).toBe("v2");
    expect(health.indexed_chains?.some((c) => c.chain_id === 56)).toBe(true);

    const spent = await indexer.fetchSpentNullifiers([]);
    expect(spent.size).toBe(0);
  });

  it("reports whether BSC Testnet (97) is configured on the target backend", async () => {
    const backend = new HttpTransferBackendClient({ baseUrl: backendUrl });
    const configService = new AnomaConfigurationService(backend);
    const chains = await configService.getSupportedChains();
    const bscTestnet = chains.find((c) => c.chainId === 97);
    if (!bscTestnet) {
      // Honest check: production pay.v2.prod.heliax.app does not expose chainId 97.
      expect(bscTestnet).toBeUndefined();
    } else {
      expect(bscTestnet.testnet).toBe(true);
    }
  });
});
