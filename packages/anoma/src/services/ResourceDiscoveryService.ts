import type {
  AppResource,
  EncryptedResource,
  NetworkAddress,
  SupportedChainConfig,
  UserKeyring,
} from "@anomaorg/anoma-app-sdk";
import { toHex } from "@anomaorg/anoma-app-sdk/primitives";
import { createLogger } from "@veil/shared";
import { assertAnomaInitialized } from "../client/AnomaClient";
import {
  computePrivateBalances,
  type IndexerTransport,
  type PrivateBalanceResult,
} from "../resources/balanceService";
import { HttpStatusError } from "../transport/httpClient";

const logger = createLogger("anoma:discovery");

export interface ResourceDiscoveryResult extends PrivateBalanceResult {
  discoveredEncryptedCount: number;
  unspentResources: AppResource[];
}

/**
 * Discovers, decrypts, and filters unspent shielded resources for a user keyring.
 * Automatically registers the user's discovery key if the Indexer returns 401/404.
 */
export class ResourceDiscoveryService {
  private readonly indexer: IndexerTransport;

  constructor(indexer: IndexerTransport) {
    this.indexer = indexer;
  }

  async discoverBalances(input: {
    keyring: UserKeyring;
    chains: SupportedChainConfig[];
    pricesUsd?: Record<NetworkAddress, number>;
  }): Promise<ResourceDiscoveryResult> {
    assertAnomaInitialized();

    const discoveryPrivateKeyHex = toHex(input.keyring.discoveryKeyPair.privateKey);
    const discoveryPublicKeyHex = toHex(input.keyring.discoveryKeyPair.publicKey);

    let encryptedResources: EncryptedResource[];
    try {
      encryptedResources = await this.indexer.fetchEncryptedResources(discoveryPrivateKeyHex);
    } catch (error) {
      if (
        error instanceof HttpStatusError &&
        (error.httpStatus === 401 || error.httpStatus === 404)
      ) {
        logger.info("Discovery key unregistered on indexer; registering key and retrying");
        await this.indexer.registerDiscoveryKey({
          publicKeyHex: discoveryPublicKeyHex,
          secretKeyHex: discoveryPrivateKeyHex,
        });
        encryptedResources = await this.indexer.fetchEncryptedResources(
          discoveryPrivateKeyHex
        );
      } else {
        throw error;
      }
    }

    const preliminary = await computePrivateBalances({
      keyring: input.keyring,
      chains: input.chains,
      encryptedResources,
      spentNullifiers: new Set(),
      pricesUsd: input.pricesUsd,
    });

    // Re-compute nullifiers only if encrypted resources yielded candidate owned notes
    if (preliminary.unspentResourceCount === 0) {
      return {
        ...preliminary,
        discoveredEncryptedCount: encryptedResources.length,
        unspentResources: [],
      };
    }

    const {
      deserializeResourcesPayload,
      pickNonEphemeralResources,
      attachNullifiers,
      NullifierKey,
    } = await import("@anomaorg/anoma-app-sdk");

    const decrypted = await deserializeResourcesPayload(
      input.keyring.encryptionKeyPair.privateKey,
      encryptedResources
    );
    const owned = attachNullifiers(
      pickNonEphemeralResources(decrypted),
      new NullifierKey(input.keyring.nullifierKeyPair.nk)
    );
    const spentNullifiers = await this.indexer.fetchSpentNullifiers(
      owned.map((r) => r.nullifierHex)
    );

    const finalBalances = await computePrivateBalances({
      keyring: input.keyring,
      chains: input.chains,
      encryptedResources,
      spentNullifiers,
      pricesUsd: input.pricesUsd,
    });

    return {
      ...finalBalances,
      discoveredEncryptedCount: encryptedResources.length,
      unspentResources: finalBalances.resources,
    };
  }
}
