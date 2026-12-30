import type { Parameters, SupportedChainConfig } from "@anomaorg/anoma-app-sdk";
import { bigIntReplacer, fromHex } from "@anomaorg/anoma-app-sdk/primitives";
import type { Address, Hex } from "viem";
import { z } from "zod";

const evmAddressSchema = z
  .string()
  .regex(/^0x[0-9a-fA-F]{40}$/, "Expected 20-byte EVM address");

const hex32Schema = z
  .string()
  .regex(/^(0x)?[0-9a-fA-F]{64}$/, "Expected 32-byte hex string");

const compressedPubKeyHexSchema = z
  .string()
  .regex(/^(0x)?[0-9a-fA-F]{66}$/, "Expected 33-byte compressed pubkey hex");

export const backendTokenSchema = z.object({
  symbol: z.string().min(1),
  name: z.string().min(1),
  decimals: z.number().int().nonnegative(),
  address: evmAddressSchema,
  feeEnabled: z.boolean(),
  apy: z.number().nullable().optional(),
  swapProviders: z.array(z.string()).optional(),
  kind: z.string().optional(),
});

export const networkConfigurationItemSchema = z.object({
  chain: z.string().min(1),
  chainId: z.number().int().positive(),
  caip2ChainId: z.string().optional(),
  enabled: z.boolean(),
  testnet: z.boolean(),
  protocolAdapterAddress: evmAddressSchema,
  trivialLogicVerifyingKey: z.string().optional(),
  transferLogicVerifyingKey: hex32Schema,
  forwarderAddress: evmAddressSchema,
  percentageFee: z.number().nonnegative(),
  baseFee: z.number().nonnegative().optional().default(0),
  resourceFee: z.number().nonnegative().optional().default(0),
  feeDiscoveryPk: compressedPubKeyHexSchema,
  feeEncryptionPk: compressedPubKeyHexSchema,
  feeAuthorityPk: compressedPubKeyHexSchema,
  feeNullifierKeyCommitment: hex32Schema,
  genericCallForwarderAddress: evmAddressSchema,
  genericCallLogicVerifyingKey: hex32Schema,
  tokens: z.array(backendTokenSchema),
  settings: z
    .object({
      maxResources: z.number().int().positive().optional(),
    })
    .optional(),
});

export const configurationAllResponseSchema = z.object({
  configurations: z.array(networkConfigurationItemSchema),
});

export const backendHealthResponseSchema = z.object({
  status: z.literal("ok"),
  version: z.string(),
  commit: z.string().optional(),
  service: z.string().optional(),
  api_version: z.string().optional(),
  transactions_enabled: z.boolean().optional(),
});

export const sendTransactionResponseSchema = z.object({
  requestId: z.string().uuid(),
});

export const backendClientStatusSchema = z.enum([
  "pending",
  "validating",
  "proofGeneration",
  "broadcast",
  "completed",
  "failed",
  "New",
  "Proving",
  "Proven",
  "Submitted",
  "Failed",
  "Unprocessable",
]);

export const transactionResultResponseSchema = z.object({
  requestId: z.string().uuid(),
  status: backendClientStatusSchema,
  transactionHash: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
});

export const feeResponseSchema = z.object({
  baseFee: z.string(),
  percentageFee: z.string(),
  token: z.object({
    name: z.string(),
    symbol: z.string(),
    decimals: z.number().int().nonnegative(),
  }),
});

export const tokenPricesResponseSchema = z.object({
  prices: z.array(
    z.object({
      network: z.string(),
      address: evmAddressSchema,
      usdPrice: z.number().nonnegative(),
      lastUpdatedAt: z.string(),
    })
  ),
});

export const indexerHealthResponseSchema = z.object({
  status: z.literal("ok"),
  version: z.string(),
  service: z.string().optional(),
  api_version: z.string().optional(),
  indexed_contracts: z
    .array(
      z.object({
        chain_id: z.number().int(),
        contract_address: evmAddressSchema,
        last_block: z.number().int(),
      })
    )
    .optional(),
  indexed_chains: z
    .array(
      z.object({
        chain_id: z.number().int(),
        last_block: z.number().int(),
      })
    )
    .optional(),
});

export const indexerAddKeysResponseSchema = z.object({
  status: z.literal("ok"),
});

export const indexerResourceItemSchema = z.object({
  resource_payload: z.object({
    blob: z.string().regex(/^0x[0-9a-fA-F]+$/),
    id: z.string().optional(),
  }),
  transaction_hash: z.string(),
  transaction_timestamp: z.number().optional(),
});

export const indexerResourcesResponseSchema = z.object({
  resources: z.array(
    z.object({
      chain: z.number().int(),
      contract: z.string(),
      resources: z.array(indexerResourceItemSchema),
    })
  ),
});

export const nullifyingTransactionsResponseSchema = z.array(
  z.object({
    chain_id: z.number().int(),
    contract_address: evmAddressSchema,
    nullifiers: z.array(
      z.object({
        timestamp: z.number(),
        tag: z.string(),
        transaction_hash: z.string(),
      })
    ),
  })
);

export type NetworkConfigurationItem = z.infer<typeof networkConfigurationItemSchema>;
export type BackendHealthResponse = z.infer<typeof backendHealthResponseSchema>;
export type IndexerHealthResponse = z.infer<typeof indexerHealthResponseSchema>;
export type TokenPricesResponse = z.infer<typeof tokenPricesResponseSchema>;
export type RawIndexerResourcesResponse = z.infer<typeof indexerResourcesResponseSchema>;
export type RawNullifyingTransactionsResponse = z.infer<
  typeof nullifyingTransactionsResponseSchema
>;

function ensureHexPrefix(hex: string): Hex {
  return (hex.startsWith("0x") ? hex : `0x${hex}`) as Hex;
}

/** Maps a validated `/configuration/all` item into the SDK's {@link SupportedChainConfig}. */
export function mapNetworkConfigurationToSupportedChain(
  config: NetworkConfigurationItem
): SupportedChainConfig {
  return {
    chainId: config.chainId,
    enabled: config.enabled,
    testnet: config.testnet,
    network: config.chain,
    protocolAdapterAddress: config.protocolAdapterAddress as Address,
    transferLogicVerifyingKey: config.transferLogicVerifyingKey.replace(/^0x/, ""),
    forwarderAddress: config.forwarderAddress as Address,
    percentageFee: config.percentageFee,
    baseFee: config.baseFee,
    resourceFee: config.resourceFee,
    genericCallForwarderAddress: config.genericCallForwarderAddress as Address,
    genericCallLogicVerifyingKey: config.genericCallLogicVerifyingKey.replace(/^0x/, ""),
    tokens: config.tokens.map((t) => ({
      address: t.address as Address,
      decimals: t.decimals,
      name: t.name,
      symbol: t.symbol,
      network: config.chain,
      feeEnabled: t.feeEnabled,
      apy: t.apy,
      swapProviders: t.swapProviders?.filter((p): p is "bebop" => p === "bebop"),
    })),
    feePublicKeys: {
      authorityPublicKey: fromHex(ensureHexPrefix(config.feeAuthorityPk)),
      discoveryPublicKey: fromHex(ensureHexPrefix(config.feeDiscoveryPk)),
      encryptionPublicKey: fromHex(ensureHexPrefix(config.feeEncryptionPk)),
      nullifierKeyCommitment: fromHex(ensureHexPrefix(config.feeNullifierKeyCommitment)),
    },
  };
}

/**
 * Converts camelCase `EncodedResource` fields inside SDK v2 `Parameters` (`{ resources }`)
 * into snake_case fields expected by the Anoma backend, keeping `bigint` lossless.
 */
export function serializeParametersForBackend(parameters: Parameters): string {
  const camelToSnake = (key: string): string =>
    key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`).replace(/^_/, "");

  const formatResource = (resource: Record<string, unknown>) =>
    Object.fromEntries(
      Object.entries(resource).map(([key, value]) => [camelToSnake(key), value])
    );

  const wirePayload = {
    resources: parameters.resources.map((entry) => {
      if ("consumed" in entry) {
        return {
          consumed: {
            ...entry.consumed,
            resource: formatResource(
              entry.consumed.resource as unknown as Record<string, unknown>
            ),
          },
        };
      }
      return {
        created: {
          ...entry.created,
          resource: formatResource(
            entry.created.resource as unknown as Record<string, unknown>
          ),
        },
      };
    }),
  };

  return JSON.stringify(wirePayload, bigIntReplacer);
}
