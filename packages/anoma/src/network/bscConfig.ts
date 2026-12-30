import type { SupportedChainConfig, TokenRegistry, UserPublicKeys } from "@anomaorg/anoma-app-sdk";
import { ValidationError } from "@veil/shared";
import { isAddress, type Address, type Chain } from "viem";
import { bsc, bscTestnet } from "viem/chains";

export type BscNetworkKind = "bsc" | "bsc-testnet";

export interface BscChainMetadata {
  kind: BscNetworkKind;
  viemChain: Chain;
  chainId: 56 | 97;
  defaultExplorerUrl: string;
}

export const BSC_CHAIN_METADATA: Record<BscNetworkKind, BscChainMetadata> = {
  bsc: {
    kind: "bsc",
    viemChain: bsc,
    chainId: 56,
    defaultExplorerUrl: "https://bscscan.com",
  },
  "bsc-testnet": {
    kind: "bsc-testnet",
    viemChain: bscTestnet,
    chainId: 97,
    defaultExplorerUrl: "https://testnet.bscscan.com",
  },
};

export function getBscChainMetadata(chainId: number): BscChainMetadata {
  if (chainId === 56) return BSC_CHAIN_METADATA.bsc;
  if (chainId === 97) return BSC_CHAIN_METADATA["bsc-testnet"];
  throw new ValidationError(`Unsupported BSC chainId: ${chainId}. Expected 56 or 97.`);
}

export interface BuildBscConfigInput {
  chainId: 56 | 97;
  enabled: boolean;
  protocolAdapterAddress: Address;
  forwarderAddress: Address;
  genericCallForwarderAddress: Address;
  transferLogicVerifyingKey: string;
  genericCallLogicVerifyingKey: string;
  feePublicKeys: UserPublicKeys;
  tokens: TokenRegistry[];
  percentageFee?: number;
  baseFee?: number;
  resourceFee?: number;
}

/**
 * Constructs a validated {@link SupportedChainConfig} for BNB Smart Chain using
 * verified deployment addresses (from the Anoma Transfer Backend `/configuration`
 * or validated environment config). Never hardcodes unverified contract addresses.
 */
export function buildBscSupportedChainConfig(input: BuildBscConfigInput): SupportedChainConfig {
  const meta = getBscChainMetadata(input.chainId);

  if (
    !isAddress(input.protocolAdapterAddress) ||
    !isAddress(input.forwarderAddress) ||
    !isAddress(input.genericCallForwarderAddress)
  ) {
    throw new ValidationError("Invalid BSC Anoma contract address");
  }

  if (!/^[0-9a-fA-F]{64}$/.test(input.transferLogicVerifyingKey)) {
    throw new ValidationError("transferLogicVerifyingKey must be a 32-byte (64-char) hex string");
  }

  return {
    chainId: meta.chainId,
    enabled: input.enabled,
    testnet: meta.chainId === 97,
    network: meta.kind,
    networkName: meta.viemChain.name,
    protocolAdapterAddress: input.protocolAdapterAddress,
    forwarderAddress: input.forwarderAddress,
    genericCallForwarderAddress: input.genericCallForwarderAddress,
    transferLogicVerifyingKey: input.transferLogicVerifyingKey,
    genericCallLogicVerifyingKey: input.genericCallLogicVerifyingKey,
    feePublicKeys: input.feePublicKeys,
    tokens: input.tokens,
    percentageFee: input.percentageFee ?? 0,
    baseFee: input.baseFee ?? 0,
    resourceFee: input.resourceFee ?? 0,
    explorerUrl: meta.defaultExplorerUrl,
    explorerName: "BscScan",
  };
}
