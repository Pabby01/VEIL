import {
  TransferBuilder,
  type MintResources,
  type Parameters,
  type Permit2Data,
  type SupportedChainConfig,
  type UserKeyring,
} from "@anomaorg/anoma-app-sdk";
import { ValidationError } from "@veil/shared";
import { isAddress, type Address } from "viem";
import { assertAnomaInitialized } from "../client/AnomaClient";

export interface DepositDraft {
  mintResources: MintResources;
  actionTreeWitnessHex: string;
}

/**
 * Step 1 of a shielded deposit (mint): creates the ephemeral wrap and persistent
 * shielded resource pair and produces the Permit2 witness digest (`0x...`) for
 * the user's EVM wallet to sign.
 */
export async function createDepositDraft(input: {
  keyring: UserKeyring;
  chain: SupportedChainConfig;
  evmAddress: Address;
  tokenAddress: Address;
  quantity: bigint;
}): Promise<DepositDraft> {
  assertAnomaInitialized();
  if (!isAddress(input.evmAddress) || !isAddress(input.tokenAddress)) {
    throw new ValidationError("Invalid EVM or token contract address");
  }
  if (input.quantity <= 0n) {
    throw new ValidationError("Deposit quantity must be greater than zero");
  }

  const builder = await TransferBuilder.init(input.chain.transferLogicVerifyingKey);
  const mintResources = builder.client.createMintResources({
    userAddress: input.evmAddress,
    forwarderAddress: input.chain.forwarderAddress,
    token: input.tokenAddress,
    quantity: input.quantity,
    keyring: input.keyring,
  });

  return {
    mintResources,
    actionTreeWitnessHex: mintResources.actionTree.toWitness(),
  };
}

/**
 * Step 2 of a shielded deposit: attaches the wallet's Permit2 signature and
 * produces the `Parameters` payload for the Anoma Transfer Backend.
 */
export async function finalizeDepositParameters(input: {
  keyring: UserKeyring;
  chain: SupportedChainConfig;
  mintResources: MintResources;
  permit2Data: Permit2Data;
  evmAddress: Address;
  tokenAddress: Address;
}): Promise<Parameters> {
  assertAnomaInitialized();
  const builder = await TransferBuilder.init(input.chain.transferLogicVerifyingKey);
  return builder.buildMintParameters(
    input.mintResources,
    input.permit2Data,
    input.evmAddress,
    input.tokenAddress,
    input.keyring
  );
}
