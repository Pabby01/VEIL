import {
  aggregateTokenBalances,
  attachNullifiers,
  deserializeResourcesPayload,
  NullifierKey,
  pickNonEphemeralResources,
  type AggregatedTokenBalancesOutput,
  type AppResource,
  type EncryptedResource,
  type NetworkAddress,
  type SupportedChainConfig,
  type TokenRegistry,
  type UserKeyring,
} from "@anomaorg/anoma-app-sdk";
import { normalizeHex, toHex } from "@anomaorg/anoma-app-sdk/primitives";
import type { Address } from "viem";
import { assertAnomaInitialized } from "../client/AnomaClient";

/**
 * Transport contract for the external Anoma Indexer service.
 * Note: `@anomaorg/anoma-app-sdk@2.0.1` removed `IndexerClient`; VEIL binds
 * the HTTP transport here once live AnomaPay Indexer endpoints are configured.
 */
export interface IndexerTransport {
  registerDiscoveryKey(input: { publicKeyHex: string; secretKeyHex: string }): Promise<void>;
  fetchEncryptedResources(discoveryPrivateKeyHex: string): Promise<EncryptedResource[]>;
  fetchSpentNullifiers(nullifierHexes: string[]): Promise<Set<string>>;
}

export interface PrivateBalanceResult extends AggregatedTokenBalancesOutput {
  spentNullifierCount: number;
  unspentResourceCount: number;
}

/**
 * Decrypts encrypted resources locally using the user's encryption key, filters out
 * ephemeral and spent resources, and aggregates unspent balances per token.
 */
export async function computePrivateBalances(input: {
  keyring: UserKeyring;
  chains: SupportedChainConfig[];
  encryptedResources: EncryptedResource[];
  spentNullifiers: Set<string>;
  pricesUsd?: Record<NetworkAddress, number>;
}): Promise<PrivateBalanceResult> {
  assertAnomaInitialized();

  const decrypted = await deserializeResourcesPayload(
    input.keyring.encryptionKeyPair.privateKey,
    input.encryptedResources
  );
  const persistent = pickNonEphemeralResources(decrypted);
  const withNullifiers = attachNullifiers(
    persistent,
    new NullifierKey(input.keyring.nullifierKeyPair.nk)
  );

  const chainById = new Map(input.chains.map((c) => [c.chainId, c]));
  const available: AppResource[] = [];
  let spentNullifierCount = 0;

  for (const item of withNullifiers) {
    if (input.spentNullifiers.has(normalizeHex(item.nullifierHex))) {
      spentNullifierCount++;
      continue;
    }
    const chain = chainById.get(item.chainId);
    if (!chain) continue;

    available.push({
      ...item.encoded,
      chainId: item.chainId,
      network: chain.network,
      erc20TokenAddress: item.erc20TokenAddress,
      forwarder: item.forwarder,
    });
  }

  const allTokens: TokenRegistry[] = input.chains.flatMap((c) => c.tokens);
  const aggregated = aggregateTokenBalances(available, allTokens, input.pricesUsd ?? {});

  return {
    ...aggregated,
    spentNullifierCount,
    unspentResourceCount: available.length,
  };
}

/**
 * End-to-end balance retrieval using an {@link IndexerTransport}.
 * TODO: Implement HTTP `IndexerTransport` against the configured `ANOMA_INDEXER_URL`
 * once live endpoint access and API schema verification are completed.
 */
export async function retrievePrivateBalances(input: {
  keyring: UserKeyring;
  chains: SupportedChainConfig[];
  indexer: IndexerTransport;
  pricesUsd?: Record<NetworkAddress, number>;
}): Promise<PrivateBalanceResult> {
  assertAnomaInitialized();

  const discoveryPrivateKeyHex = toHex(input.keyring.discoveryKeyPair.privateKey);
  const discoveryPublicKeyHex = toHex(input.keyring.discoveryKeyPair.publicKey);

  await input.indexer.registerDiscoveryKey({
    publicKeyHex: discoveryPublicKeyHex,
    secretKeyHex: discoveryPrivateKeyHex,
  });

  const encryptedResources = await input.indexer.fetchEncryptedResources(discoveryPrivateKeyHex);

  const decrypted = await deserializeResourcesPayload(
    input.keyring.encryptionKeyPair.privateKey,
    encryptedResources
  );
  const owned = attachNullifiers(
    pickNonEphemeralResources(decrypted),
    new NullifierKey(input.keyring.nullifierKeyPair.nk)
  );

  const spentNullifiers =
    owned.length > 0
      ? await input.indexer.fetchSpentNullifiers(owned.map((r) => r.nullifierHex))
      : new Set<string>();

  return computePrivateBalances({
    keyring: input.keyring,
    chains: input.chains,
    encryptedResources,
    spentNullifiers,
    pricesUsd: input.pricesUsd,
  });
}

export type ResourceFilter = {
  chainId: number;
  erc20TokenAddress: Address;
};
