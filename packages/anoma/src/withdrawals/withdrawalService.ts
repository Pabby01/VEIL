import {
  nativeSymbolFor,
  ParametersDraftResolver,
  PayloadBuilder,
  TransferBuilder,
  type AppResource,
  type Parameters,
  type SupportedChainConfig,
  type TokenRegistry,
  type UserKeyring,
} from "@anomaorg/anoma-app-sdk";
import { AnomaSdkError, ValidationError } from "@veil/shared";
import { isAddress, type Address } from "viem";
import { getPublicKeys } from "../addresses/payAddressService";
import { assertAnomaInitialized } from "../client/AnomaClient";

export interface PreparedWithdrawal {
  parameters: Parameters;
  supportsNativeUnwrap: boolean;
  nativeSymbol?: string;
}

/**
 * Builds and signs an authorized shielded-to-EVM withdrawal (burn) payload.
 * Note: Per audited SDK `withdrawWrappedToken.ts`, native token unwrap via
 * `nativeSymbolFor` is NOT enabled on `bsc` (only ERC-20 withdrawal is active).
 */
export async function prepareWithdrawal(input: {
  keyring: UserKeyring;
  chain: SupportedChainConfig;
  userResources: AppResource[];
  token: TokenRegistry;
  destinationEvmAddress: Address;
  quantity: bigint;
}): Promise<PreparedWithdrawal> {
  assertAnomaInitialized();
  if (!isAddress(input.destinationEvmAddress)) {
    throw new ValidationError("Invalid EVM withdrawal destination address");
  }
  if (input.quantity <= 0n) {
    throw new ValidationError("Withdrawal quantity must be greater than zero");
  }

  const builder = await TransferBuilder.init(input.chain.transferLogicVerifyingKey);
  const resolver = new ParametersDraftResolver(
    builder,
    getPublicKeys(input.keyring),
    input.keyring.nullifierKeyPair.nk,
    input.chain
  );

  resolver.addReceiver({
    type: "EvmAddress",
    address: input.destinationEvmAddress,
    quantity: input.quantity,
    token: input.token,
  });

  let parameters: Parameters;
  try {
    const resolved = resolver.build(input.userResources);
    parameters = new PayloadBuilder(resolved)
      .withAuthorization(input.keyring.authorityKeyPair.privateKey)
      .build();
  } catch (error) {
    throw new AnomaSdkError(
      error instanceof Error ? error.message : "Failed to prepare withdrawal",
      error
    );
  }

  const nativeSymbol = nativeSymbolFor(input.token);
  return {
    parameters,
    supportsNativeUnwrap: Boolean(nativeSymbol),
    nativeSymbol,
  };
}
