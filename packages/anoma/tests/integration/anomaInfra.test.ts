import { toHex } from "@anomaorg/anoma-app-sdk/primitives";
import { beforeAll, describe, expect, it } from "vitest";
import {
  AnomaConfigurationService,
  createDepositDraft,
  deriveKeyringFromIkm,
  FeeEstimationService,
  finalizeDepositParameters,
  getPayAddress,
  getPublicKeys,
  HttpIndexerClient,
  HttpTransferBackendClient,
  initAnomaAdapter,
  prepareShieldedTransfer,
  ResourceDiscoveryService,
  TransactionStatusService,
  TransferSubmissionService,
  type SupportedChainConfig,
} from "../../src/index";
import { makeOwnedAppResource } from "../helpers/resourceFactory";

/**
 * Local Integration Suite: Exercises the full 12-step VEIL payment lifecycle
 * using HttpTransferBackendClient + HttpIndexerClient + AnomaHttpClient over an
 * in-process fetch router + real Anoma WASM SDK primitives.
 * NOTE: Validates serialization, Zod schemas, 401 key-registration retry,
 * idempotency, and status polling locally — NOT a live blockchain transaction.
 */
describe("Local Integration: Anoma Infrastructure & 12-Step Lifecycle", () => {
  const transferLogicVk =
    "bcab4a348e091a47923a602d09d79077ff8a31f227355c9acdf628b6900db9f3";
  const genericCallVk =
    "3f3c5332e8a24ab34a30884f6761e1cb4eca8293f991e5a3a141b8e5a3ccf09f";

  const baseUrl = "https://local-anoma-router.internal";
  const registeredKeys = new Set<string>();
  const submittedBodies: Array<{ path: string; body: Record<string, unknown> }> = [];
  let statusCalls = 0;
  let localFetch: typeof fetch;

  beforeAll(async () => {
    await initAnomaAdapter();
    const feeKeyring = deriveKeyringFromIkm("veil-local-fee-seed", "veil:local:fee");
    const feePk = getPublicKeys(feeKeyring);

    const jsonResponse = (code: number, data: unknown) =>
      new Response(JSON.stringify(data), {
        status: code,
        headers: { "content-type": "application/json" },
      });

    localFetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const fullUrl = typeof input === "string" ? input : input.toString();
      const url = fullUrl.startsWith(baseUrl) ? fullUrl.slice(baseUrl.length) : fullUrl;
      const method = (init?.method ?? "GET").toUpperCase();
      const rawBody = typeof init?.body === "string" ? init.body : "";

      if (method === "GET" && url === "/configuration/all") {
        return jsonResponse(200, {
          configurations: [
            {
              chain: "bsc-testnet",
              chainId: 97,
              caip2ChainId: "eip155:97",
              enabled: true,
              testnet: true,
              protocolAdapterAddress: "0x2000000000000000000000000000000000000002",
              transferLogicVerifyingKey: transferLogicVk,
              forwarderAddress: "0x1000000000000000000000000000000000000001",
              percentageFee: 0,
              feeDiscoveryPk: toHex(feePk.discoveryPublicKey).replace(/^0x/, ""),
              feeEncryptionPk: toHex(feePk.encryptionPublicKey).replace(/^0x/, ""),
              feeAuthorityPk: toHex(feePk.authorityPublicKey).replace(/^0x/, ""),
              feeNullifierKeyCommitment: toHex(feePk.nullifierKeyCommitment).replace(/^0x/, ""),
              genericCallForwarderAddress: "0x3000000000000000000000000000000000000003",
              genericCallLogicVerifyingKey: genericCallVk,
              tokens: [
                {
                  symbol: "USDC",
                  name: "USD Coin (Local Test)",
                  decimals: 18,
                  address: "0x64544969ed7EBf5f083679233325356EbE738930",
                  feeEnabled: true,
                  kind: "token",
                },
              ],
            },
          ],
        });
      }

      if (method === "POST" && url === "/add_key") {
        const parsed = JSON.parse(rawBody) as { secret_key: string };
        registeredKeys.add(parsed.secret_key);
        return jsonResponse(200, { status: "ok" });
      }

      if (method === "GET" && url.startsWith("/tags/")) {
        const key = decodeURIComponent(url.slice("/tags/".length));
        if (!registeredKeys.has(key)) {
          return jsonResponse(401, { errors: { detail: "invalid or missing discovery key" } });
        }
        return jsonResponse(200, { resources: [] });
      }

      if (method === "POST" && url === "/nullifying-transactions") {
        return jsonResponse(200, []);
      }

      if (method === "POST" && url === "/transactions/bsc-testnet/estimate-fee") {
        return jsonResponse(200, {
          baseFee: "0",
          percentageFee: "0",
          token: { name: "USD Coin (Local Test)", symbol: "USDC", decimals: 18 },
        });
      }

      if (method === "POST" && url === "/transactions/bsc-testnet") {
        submittedBodies.push({ path: url, body: JSON.parse(rawBody) as Record<string, unknown> });
        return jsonResponse(200, { requestId: "11111111-1111-4111-8111-111111111111" });
      }

      if (method === "GET" && url === "/transactions/11111111-1111-4111-8111-111111111111") {
        statusCalls++;
        return jsonResponse(200, {
          requestId: "11111111-1111-4111-8111-111111111111",
          status: statusCalls >= 2 ? "completed" : "proofGeneration",
          transactionHash: statusCalls >= 2 ? `0x${"ab".repeat(32)}` : null,
        });
      }

      return jsonResponse(404, { error: "Not found" });
    }) as typeof fetch;
  });

  it("executes local 12-step payment lifecycle with real SDK payloads and Zod HTTP validation", async () => {
    const backendClient = new HttpTransferBackendClient({
      baseUrl,
      fetchImpl: localFetch,
    });
    const indexerClient = new HttpIndexerClient({
      baseUrl,
      fetchImpl: localFetch,
    });

    const configService = new AnomaConfigurationService(backendClient);
    const discoveryService = new ResourceDiscoveryService(indexerClient);
    const feeService = new FeeEstimationService(backendClient);
    const submissionService = new TransferSubmissionService(backendClient);
    const statusService = new TransactionStatusService(backendClient);

    // 1-3: Init + Keyrings + Pay Address
    const sender = deriveKeyringFromIkm("veil-local-sender-ikm-material", "veil:local:sender");
    const recipient = deriveKeyringFromIkm("veil-local-recip-ikm-material", "veil:local:recip");
    const recipientAddress = getPayAddress(recipient);
    expect(recipientAddress.length).toBeGreaterThan(100);

    const chain: SupportedChainConfig = await configService.getBscConfig(97);
    const token = chain.tokens[0]!;

    // 4: Resource discovery (auto-registers key on 401 and retries)
    const initialDiscovery = await discoveryService.discoverBalances({
      keyring: sender,
      chains: [chain],
    });
    expect(initialDiscovery.unspentResourceCount).toBe(0);
    expect(registeredKeys.has(toHex(sender.discoveryKeyPair.privateKey))).toBe(true);

    // 5-6: Deposit payload construction + fee estimation + idempotent submission
    const depositDraft = await createDepositDraft({
      keyring: sender,
      chain,
      evmAddress: "0x4000000000000000000000000000000000000004",
      tokenAddress: token.address,
      quantity: 5_000_000_000_000_000_000n,
    });
    const depositParams = await finalizeDepositParameters({
      keyring: sender,
      chain,
      mintResources: depositDraft.mintResources,
      permit2Data: {
        deadline: Math.floor(Date.now() / 1000) + 600,
        nonce: "01",
        signature: `0x${"00".repeat(65)}`,
      },
      evmAddress: "0x4000000000000000000000000000000000000004",
      tokenAddress: token.address,
    });

    const fee = await feeService.estimateTransferFee({
      network: chain.network,
      feeTokenSymbolOrAddress: token.address,
      transaction: depositParams,
    });
    expect(fee.token.symbol).toBe("USDC");

    const depositSubmission = await submissionService.submit({
      idempotencyKey: "deposit-idem-1",
      network: chain.network,
      parameters: depositParams,
    });
    expect(depositSubmission.requestUuid).toBe("11111111-1111-4111-8111-111111111111");

    // 7-11: Shielded transfer using owned resource + idempotency replay + status polling
    const pub = getPublicKeys(sender);
    const ownedNote = makeOwnedAppResource({
      quantity: 5_000_000_000_000_000_000n,
      logicVerifyingKey: chain.transferLogicVerifyingKey,
      forwarderAddress: chain.forwarderAddress,
      token,
      nkCommitmentBytes: pub.nullifierKeyCommitment,
      authorityPublicKey: pub.authorityPublicKey,
      encryptionPublicKey: pub.encryptionPublicKey,
      chainId: 97,
      network: "bsc-testnet",
    });

    const preparedTransfer = await prepareShieldedTransfer({
      keyring: sender,
      chain,
      userResources: [ownedNote],
      recipient: {
        payAddress: recipientAddress,
        quantity: 2_000_000_000_000_000_000n,
        token,
      },
    });

    const firstSubmit = await submissionService.submit({
      idempotencyKey: "transfer-idem-1",
      network: chain.network,
      parameters: preparedTransfer.parameters,
    });
    const replaySubmit = await submissionService.submit({
      idempotencyKey: "transfer-idem-1",
      network: chain.network,
      parameters: preparedTransfer.parameters,
    });
    expect(replaySubmit.requestUuid).toBe(firstSubmit.requestUuid);
    expect(submittedBodies).toHaveLength(2);

    // Verify snake_case wire conversion in submitted payload
    const transferWire = submittedBodies[1]!.body as {
      resources: Array<{ consumed?: { resource: Record<string, unknown> } }>;
    };
    expect(transferWire.resources[0]?.consumed?.resource).toHaveProperty("logic_ref");
    expect(transferWire.resources[0]?.consumed?.resource).toHaveProperty("nk_commitment");

    const terminal = await statusService.waitForTerminalStatus(firstSubmit.requestUuid!, {
      intervalMs: 5,
      maxAttempts: 5,
    });
    expect(terminal.state).toBe("Submitted");
    expect(terminal.onChainTxHash).toMatch(/^0x[0-9a-f]{64}$/);
  });
});
