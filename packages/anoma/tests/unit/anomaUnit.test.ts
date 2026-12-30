import { describe, expect, it } from "vitest";
import {
  buildBscSupportedChainConfig,
  deriveKeyringFromIkm,
  getPublicKeys,
  initAnomaAdapter,
  parsePayAddress,
  pollTransactionStatus,
  prepareWithdrawal,
  retrievePrivateBalances,
  submitPreparedTransfer,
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
});
