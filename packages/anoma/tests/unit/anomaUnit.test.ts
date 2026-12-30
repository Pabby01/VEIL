import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  AnomaHttpClient,
  buildBscSupportedChainConfig,
  deriveKeyringFromIkm,
  getPublicKeys,
  initAnomaAdapter,
  parsePayAddress,
  pollTransactionStatus,
  prepareWithdrawal,
  retrievePrivateBalances,
  submitPreparedTransfer,
  TransferSubmissionService,
  type IndexerTransport,
  type TransferBackendTransport,
} from "../../src/index";

describe("@veil/anoma unit tests", () => {
  it("validates BSC chain config inputs", () => {
    const feeKeyring = deriveKeyringFromIkm("veil-unit-fee-seed-material", "veil:unit:fee");
    expect(() =>
      buildBscSupportedChainConfig({
        chainId: 56,
        enabled: true,
        protocolAdapterAddress: "0x1234",
        forwarderAddress: "0x1000000000000000000000000000000000000001",
        genericCallForwarderAddress: "0x2000000000000000000000000000000000000002",
        transferLogicVerifyingKey: "a".repeat(64),
        genericCallLogicVerifyingKey: "b".repeat(64),
        feePublicKeys: getPublicKeys(feeKeyring),
        tokens: [],
      })
    ).toThrow(/Invalid BSC Anoma contract address/);

    const mainnet = buildBscSupportedChainConfig({
      chainId: 56,
      enabled: true,
      protocolAdapterAddress: "0x3000000000000000000000000000000000000003",
      forwarderAddress: "0x1000000000000000000000000000000000000001",
      genericCallForwarderAddress: "0x2000000000000000000000000000000000000002",
      transferLogicVerifyingKey: "a".repeat(64),
      genericCallLogicVerifyingKey: "b".repeat(64),
      feePublicKeys: getPublicKeys(feeKeyring),
      tokens: [],
    });
    expect(mainnet.testnet).toBe(false);
    expect(mainnet.explorerUrl).toBe("https://bscscan.com");
  });

  it("rejects empty IKM salt and invalid Pay Addresses", () => {
    expect(() => deriveKeyringFromIkm("valid-ikm-12345678", "  ")).toThrow();
    expect(() => parsePayAddress("not-a-valid-pay-address")).toThrow();
  });

  it("delegates indexer and backend transport interfaces cleanly", async () => {
    await initAnomaAdapter();
    const keyring = deriveKeyringFromIkm("veil-unit-transport-seed", "veil:unit");
    const feeKeyring = deriveKeyringFromIkm("veil-unit-fee-seed-material", "veil:unit:fee");
    const chain = buildBscSupportedChainConfig({
      chainId: 97,
      enabled: true,
      protocolAdapterAddress: "0x3000000000000000000000000000000000000003",
      forwarderAddress: "0x1000000000000000000000000000000000000001",
      genericCallForwarderAddress: "0x2000000000000000000000000000000000000002",
      transferLogicVerifyingKey: "a".repeat(64),
      genericCallLogicVerifyingKey: "b".repeat(64),
      feePublicKeys: getPublicKeys(feeKeyring),
      tokens: [],
    });

    let registered = false;
    const indexer: IndexerTransport = {
      async registerDiscoveryKey() {
        registered = true;
      },
      async fetchEncryptedResources() {
        return [];
      },
      async fetchSpentNullifiers() {
        return new Set();
      },
    };

    const balance = await retrievePrivateBalances({
      keyring,
      chains: [chain],
      indexer,
    });
    expect(registered).toBe(true);
    expect(balance.unspentResourceCount).toBe(0);

    const backend: TransferBackendTransport = {
      async fetchSupportedChains() {
        return [chain];
      },
      async submitTransfer() {
        return { uuid: "tx-uuid-123" };
      },
      async getTransactionStatus(uuid) {
        return { uuid, state: "Proving" };
      },
    };

    const submitted = await submitPreparedTransfer({
      backend,
      parameters: { resources: [] },
    });
    expect(submitted.uuid).toBe("tx-uuid-123");

    const status = await pollTransactionStatus({ backend, uuid: submitted.uuid });
    expect(status.state).toBe("Proving");

    await expect(
      prepareWithdrawal({
        keyring,
        chain,
        userResources: [],
        token: {
          address: "0x4000000000000000000000000000000000000004",
          decimals: 18,
          name: "Mock",
          symbol: "MCK",
          network: "bsc-testnet",
          feeEnabled: false,
        },
        destinationEvmAddress: "0x5000000000000000000000000000000000000005",
        quantity: 0n,
      })
    ).rejects.toThrow(/greater than zero/);
  });

  it("retries safe GETs on 5xx, never retries POSTs, and redacts /tags key in errors", async () => {
    let getAttempts = 0;
    let postAttempts = 0;
    const http = new AnomaHttpClient({
      baseUrl: "https://example.invalid",
      maxGetRetries: 2,
      retryDelayMs: 1,
      fetchImpl: (async (_url, init) => {
        if ((init?.method ?? "GET") === "GET") {
          getAttempts++;
          if (getAttempts === 1) {
            return new Response(JSON.stringify({ err: "transient" }), { status: 503 });
          }
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        postAttempts++;
        return new Response(JSON.stringify({ err: "fail" }), { status: 503 });
      }) as typeof fetch,
    });

    const getRes = await http.getJson("/health", z.object({ ok: z.boolean() }));
    expect(getRes.ok).toBe(true);
    expect(getAttempts).toBe(2);

    await expect(
      http.postJson("/transactions/bsc", "{}", z.object({ ok: z.boolean() }))
    ).rejects.toThrow(/HTTP 503/);
    expect(postAttempts).toBe(1);

    const secretKeyPath = `/tags/0x${"aa".repeat(32)}`;
    const badSchemaHttp = new AnomaHttpClient({
      baseUrl: "https://example.invalid",
      maxGetRetries: 0,
      fetchImpl: (async () => new Response(JSON.stringify({ wrong: 1 }), { status: 200 })) as typeof fetch,
    });
    await expect(
      badSchemaHttp.getJson(secretKeyPath, z.object({ ok: z.boolean() }))
    ).rejects.toThrow();

    try {
      await badSchemaHttp.getJson(secretKeyPath, z.object({ ok: z.boolean() }));
    } catch (err) {
      const details = (err as { details?: { path?: string } }).details;
      expect(details?.path).toBe("/tags/[REDACTED_KEY]");
    }
  });

  it("rejects idempotency key reuse with different parameters", async () => {
    const backend: TransferBackendTransport = {
      async fetchSupportedChains() {
        return [];
      },
      async submitTransfer() {
        return { uuid: "22222222-2222-4222-8222-222222222222" };
      },
      async getTransactionStatus(uuid) {
        return { uuid, state: "Proving" };
      },
    };
    const service = new TransferSubmissionService(backend);
    const dummyResource = {
      isEphemeral: false,
      quantity: 1n,
      logicRef: "a",
      labelRef: "b",
      valueRef: "c",
      nonce: "d",
      randSeed: "e",
      nkCommitment: "f",
    };

    await service.submit({
      idempotencyKey: "k-conflict",
      network: "bsc",
      parameters: { resources: [{ created: { resource: dummyResource, witnessData: {} } }] },
    });

    await expect(
      service.submit({
        idempotencyKey: "k-conflict",
        network: "bsc",
        parameters: {
          resources: [{ created: { resource: { ...dummyResource, quantity: 2n }, witnessData: {} } }],
        },
      })
    ).rejects.toThrow(/different transaction parameters/);
  });
});
