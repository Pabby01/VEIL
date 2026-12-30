import * as anomaSdk from "@anomaorg/anoma-app-sdk";
import {
  aggregateTokenBalances,
  AuthoritySigningKey,
  AuthorityVerifyingKey,
  AUTH_SIGNATURE_DOMAIN,
  Ciphertext,
  Digest,
  NullifierKey,
  PublicKey,
  randomBytes,
  Resource,
  SecretKey,
  type AppResource,
  type TokenRegistry,
} from "@anomaorg/anoma-app-sdk";
import { fromBase64, toHex } from "@anomaorg/anoma-app-sdk/primitives";
import { beforeAll, describe, expect, it } from "vitest";
import {
  buildBscSupportedChainConfig,
  computePrivateBalances,
  createDepositDraft,
  createFreshKeyring,
  decryptKeyringFromStorage,
  deriveKeyringFromIkm,
  encryptKeyringForStorage,
  getPayAddress,
  getPublicKeys,
  initAnomaAdapter,
  isAnomaAdapterInitialized,
  parsePayAddress,
  prepareMultiRecipientTransfer,
  prepareShieldedTransfer,
  prepareWithdrawal,
  restoreKeyring,
  serializeKeyring,
  validatePayAddress,
  verifyArmBindingsHealth,
} from "../../src/index";

const BSC_TESTNET_USDC: TokenRegistry = {
  address: "0x64544969ed7EBf5f083679233325356EbE738930",
  decimals: 18,
  name: "USD Coin (Test)",
  symbol: "USDC",
  network: "bsc-testnet",
  feeEnabled: false,
};

function makeOwnedAppResource(input: {
  quantity: bigint;
  logicVerifyingKey: string;
  forwarderAddress: `0x${string}`;
  token: TokenRegistry;
  nkCommitmentBytes: Uint8Array;
  authorityPublicKey: Uint8Array;
  encryptionPublicKey: Uint8Array;
}): AppResource {
  const logicRef = Digest.fromHex(input.logicVerifyingKey);
  const labelRef = anomaSdk.calculateLabelRef(input.forwarderAddress, input.token.address);
  const valueRef = anomaSdk.calculateValueRefFromAuth(
    new AuthorityVerifyingKey(input.authorityPublicKey),
    toHex(new Uint8Array(input.encryptionPublicKey))
  );
  const resource = Resource.create(
    logicRef,
    labelRef,
    input.quantity,
    valueRef,
    false,
    Digest.fromBytes(randomBytes()),
    new anomaSdk.NullifierKeyCommitment(input.nkCommitmentBytes)
  );
  return {
    ...resource.encode(),
    chainId: 97,
    network: "bsc-testnet",
    erc20TokenAddress: input.token.address,
    forwarder: input.forwarderAddress,
  };
}

describe("Anoma SDK Real Feasibility Suite (No Mocks)", () => {
  const transferLogicVk =
    "1111111111111111111111111111111111111111111111111111111111111111";
  const genericCallVk =
    "2222222222222222222222222222222222222222222222222222222222222222";
  const forwarderAddress = "0x1000000000000000000000000000000000000001" as const;

  let bscTestnetConfig: ReturnType<typeof buildBscSupportedChainConfig>;

  beforeAll(async () => {
    await initAnomaAdapter();
    const feeKeyring = deriveKeyringFromIkm("veil-fee-recipient-test-ikm", "veil:test:fee");
    bscTestnetConfig = buildBscSupportedChainConfig({
      chainId: 97,
      enabled: true,
      protocolAdapterAddress: "0x2000000000000000000000000000000000000002",
      forwarderAddress,
      genericCallForwarderAddress: "0x3000000000000000000000000000000000000003",
      transferLogicVerifyingKey: transferLogicVk,
      genericCallLogicVerifyingKey: genericCallVk,
      feePublicKeys: getPublicKeys(feeKeyring),
      tokens: [BSC_TESTNET_USDC],
    });
  });

  it("1. imports real @anomaorg/anoma-app-sdk exports", () => {
    expect(typeof anomaSdk.initSdk).toBe("function");
    expect(typeof anomaSdk.createUserKeyring).toBe("function");
    expect(typeof anomaSdk.TransferBuilder).toBe("function");
    expect(typeof anomaSdk.PayloadBuilder).toBe("function");
  });

  it("2. initializes SDK idempotently", async () => {
    await initAnomaAdapter();
    expect(isAnomaAdapterInitialized()).toBe(true);
  });

  it("3. loads WASM ARM bindings and executes Rust cryptographic primitives", async () => {
    const health = await verifyArmBindingsHealth();
    expect(health.initialized).toBe(true);
    expect(health.bindingsReady).toBe(true);
    expect(health.sampleRandomByteLength).toBe(32);

    const senderSk = SecretKey.random();
    const receiverSk = SecretKey.random();
    const ct = Ciphertext.encrypt(
      new TextEncoder().encode("veil-arm-check"),
      receiverSk.toPublicKey(),
      senderSk
    );
    expect(new TextDecoder().decode(ct.decrypt(receiverSk))).toBe("veil-arm-check");
  });

  it("4. creates fresh user keyring", () => {
    const keyring = createFreshKeyring();
    expect(keyring.authorityKeyPair.publicKey).toHaveLength(33);
    expect(keyring.discoveryKeyPair.publicKey).toHaveLength(33);
    expect(keyring.encryptionKeyPair.publicKey).toHaveLength(33);
    expect(keyring.nullifierKeyPair.cnk).toHaveLength(32);
    expect(keyring.storageKey).toHaveLength(32);
  });

  it("5. derives deterministic domain-separated key material from IKM", () => {
    const a1 = deriveKeyringFromIkm("veil-deterministic-ikm-material", "veil:salt:1");
    const a2 = deriveKeyringFromIkm("veil-deterministic-ikm-material", "veil:salt:1");
    const b1 = deriveKeyringFromIkm("veil-deterministic-ikm-material", "veil:salt:2");

    expect(toHex(a1.authorityKeyPair.privateKey)).toBe(toHex(a2.authorityKeyPair.privateKey));
    expect(toHex(a1.authorityKeyPair.privateKey)).not.toBe(
      toHex(b1.authorityKeyPair.privateKey)
    );
  });

  it("6. generates valid Base58+CRC32 Pay Address", () => {
    const keyring = deriveKeyringFromIkm("veil-pay-address-seed-material", "veil:addr");
    const payAddress = getPayAddress(keyring);
    expect(payAddress.length).toBeGreaterThan(100);
    expect(validatePayAddress(payAddress)).toBe(true);
  });

  it("7. validates Pay Address and rejects tampered checksums", () => {
    const keyring = deriveKeyringFromIkm("veil-pay-address-validate", "veil:validate");
    const payAddress = getPayAddress(keyring);
    const decoded = parsePayAddress(payAddress);
    expect(toHex(decoded.authorityPublicKey)).toBe(toHex(keyring.authorityKeyPair.publicKey));

    const tampered =
      payAddress.slice(0, -1) + (payAddress.endsWith("1") ? "2" : "1");
    expect(validatePayAddress(tampered)).toBe(false);
    expect(() => parsePayAddress(tampered)).toThrow();
  });

  it("8. serializes, encrypts, decrypts, and restores keyring securely", async () => {
    const original = createFreshKeyring();
    const json = serializeKeyring(original);
    const restored = restoreKeyring(json);
    expect(getPayAddress(restored)).toBe(getPayAddress(original));

    const wrappingKey = randomBytes() as Uint8Array<ArrayBuffer>;
    const encrypted = await encryptKeyringForStorage(original, wrappingKey);
    const decrypted = await decryptKeyringFromStorage(encrypted, wrappingKey);
    expect(getPayAddress(decrypted)).toBe(getPayAddress(original));
  });

  it("9. retrieves and aggregates private balances via ARM nullifiers and token registry", async () => {
    const keyring = deriveKeyringFromIkm("veil-balance-seed-material", "veil:balance");
    const pub = getPublicKeys(keyring);

    const r1 = makeOwnedAppResource({
      quantity: 2_500_000_000_000_000_000n,
      logicVerifyingKey: transferLogicVk,
      forwarderAddress,
      token: BSC_TESTNET_USDC,
      nkCommitmentBytes: pub.nullifierKeyCommitment,
      authorityPublicKey: pub.authorityPublicKey,
      encryptionPublicKey: pub.encryptionPublicKey,
    });
    const r2 = makeOwnedAppResource({
      quantity: 1_500_000_000_000_000_000n,
      logicVerifyingKey: transferLogicVk,
      forwarderAddress,
      token: BSC_TESTNET_USDC,
      nkCommitmentBytes: pub.nullifierKeyCommitment,
      authorityPublicKey: pub.authorityPublicKey,
      encryptionPublicKey: pub.encryptionPublicKey,
    });

    const aggregated = aggregateTokenBalances([r1, r2], [BSC_TESTNET_USDC], {});
    expect(aggregated.balancesPerToken["bsc-testnet:usdc"]?.raw).toBe(
      4_000_000_000_000_000_000n
    );

    const emptyDecrypted = await computePrivateBalances({
      keyring,
      chains: [bscTestnetConfig],
      encryptedResources: [],
      spentNullifiers: new Set(),
    });
    expect(emptyDecrypted.unspentResourceCount).toBe(0);
  });

  it("10. prepares an authorized single-recipient shielded transfer", async () => {
    const sender = deriveKeyringFromIkm("veil-sender-seed-material", "veil:sender");
    const receiver = deriveKeyringFromIkm("veil-receiver-seed-material", "veil:receiver");
    const pub = getPublicKeys(sender);

    const note = makeOwnedAppResource({
      quantity: 10_000_000_000_000_000_000n,
      logicVerifyingKey: transferLogicVk,
      forwarderAddress,
      token: BSC_TESTNET_USDC,
      nkCommitmentBytes: pub.nullifierKeyCommitment,
      authorityPublicKey: pub.authorityPublicKey,
      encryptionPublicKey: pub.encryptionPublicKey,
    });

    const prepared = await prepareShieldedTransfer({
      keyring: sender,
      chain: bscTestnetConfig,
      userResources: [note],
      recipient: {
        payAddress: getPayAddress(receiver),
        quantity: 6_000_000_000_000_000_000n,
        token: BSC_TESTNET_USDC,
      },
    });

    expect(prepared.consumedResourceCount).toBe(1);
    // 1 receiver output + 1 change output back to sender
    expect(prepared.createdResourceCount).toBe(2);

    const consumed = prepared.parameters.resources.find((r) => "consumed" in r);
    expect(
      consumed && "consumed" in consumed
        ? consumed.consumed.witnessData.TokenTransferPersistent?.senderAuthorizationSignature
        : ""
    ).toBeTruthy();
  });

  it("11. prepares an authorized multi-recipient shielded settlement", async () => {
    const sender = deriveKeyringFromIkm("veil-multi-sender-seed", "veil:multi:sender");
    const alice = deriveKeyringFromIkm("veil-multi-alice-seed", "veil:multi:alice");
    const bob = deriveKeyringFromIkm("veil-multi-bob-seed", "veil:multi:bob");
    const pub = getPublicKeys(sender);

    const note = makeOwnedAppResource({
      quantity: 10_000_000_000_000_000_000n,
      logicVerifyingKey: transferLogicVk,
      forwarderAddress,
      token: BSC_TESTNET_USDC,
      nkCommitmentBytes: pub.nullifierKeyCommitment,
      authorityPublicKey: pub.authorityPublicKey,
      encryptionPublicKey: pub.encryptionPublicKey,
    });

    const prepared = await prepareMultiRecipientTransfer({
      keyring: sender,
      chain: bscTestnetConfig,
      userResources: [note],
      recipients: [
        {
          payAddress: getPayAddress(alice),
          quantity: 3_000_000_000_000_000_000n,
          token: BSC_TESTNET_USDC,
        },
        {
          payAddress: getPayAddress(bob),
          quantity: 4_000_000_000_000_000_000n,
          token: BSC_TESTNET_USDC,
        },
      ],
    });

    expect(prepared.recipientCount).toBe(2);
    expect(prepared.consumedResourceCount).toBe(1);
    // Alice + Bob + change back to sender
    expect(prepared.createdResourceCount).toBe(3);

    // Verify authority signature format & cryptographic validity against ActionTree root
    const signingKey = AuthoritySigningKey.fromBytes(sender.authorityKeyPair.privateKey);
    const verifyingKey = AuthorityVerifyingKey.fromSigningKey(signingKey);
    const tags = prepared.parameters.resources.map((entry) => {
      if ("consumed" in entry) {
        return Resource.decode(entry.consumed.resource).nullifier(
          new NullifierKey(sender.nullifierKeyPair.nk)
        );
      }
      return Resource.decode(entry.created.resource).commitment();
    });
    const consumedEntries = prepared.parameters.resources.flatMap((entry) =>
      "consumed" in entry ? [entry.consumed] : []
    );
    const sigBase64 =
      consumedEntries[0]?.witnessData.TokenTransferPersistent?.senderAuthorizationSignature;
    expect(sigBase64).toBeTruthy();

    const sigBytes = fromBase64(sigBase64!);
    expect(() =>
      verifyingKey.verify(
        AUTH_SIGNATURE_DOMAIN,
        new anomaSdk.ActionTree(tags).root().toBytes(),
        anomaSdk.AuthoritySignature.fromBytes(sigBytes)
      )
    ).not.toThrow();
  });

  it("12. configures BNB Smart Chain and prepares BSC deposit & ERC-20 withdrawal payloads", async () => {
    expect(bscTestnetConfig.chainId).toBe(97);
    expect(bscTestnetConfig.network).toBe("bsc-testnet");

    const user = deriveKeyringFromIkm("veil-bsc-user-seed", "veil:bsc");
    const draft = await createDepositDraft({
      keyring: user,
      chain: bscTestnetConfig,
      evmAddress: "0x4000000000000000000000000000000000000004",
      tokenAddress: BSC_TESTNET_USDC.address,
      quantity: 5_000_000_000_000_000_000n,
    });
    expect(draft.actionTreeWitnessHex).toMatch(/^0x[0-9a-f]{64}$/);

    const pub = getPublicKeys(user);
    const note = makeOwnedAppResource({
      quantity: 5_000_000_000_000_000_000n,
      logicVerifyingKey: transferLogicVk,
      forwarderAddress,
      token: BSC_TESTNET_USDC,
      nkCommitmentBytes: pub.nullifierKeyCommitment,
      authorityPublicKey: pub.authorityPublicKey,
      encryptionPublicKey: pub.encryptionPublicKey,
    });

    const withdrawal = await prepareWithdrawal({
      keyring: user,
      chain: bscTestnetConfig,
      userResources: [note],
      token: BSC_TESTNET_USDC,
      destinationEvmAddress: "0x4000000000000000000000000000000000000004",
      quantity: 5_000_000_000_000_000_000n,
    });
    expect(withdrawal.supportsNativeUnwrap).toBe(false);
    expect(withdrawal.parameters.resources).toHaveLength(2);
    expect(new PublicKey(pub.encryptionPublicKey).toBase64().length).toBeGreaterThan(10);
  });
});
