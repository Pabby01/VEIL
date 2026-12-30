import {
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
import { getPublicKeys, parsePayAddress } from "../addresses/payAddressService";
import { assertAnomaInitialized } from "../client/AnomaClient";

export type BackendTransactionState =
  | "New"
  | "Proving"
  | "Proven"
  | "Submitted"
  | "Failed"
  | "Unprocessable";

export interface BackendTransactionStatus {
  uuid: string;
  state: BackendTransactionState;
  onChainTxHash?: string;
  errorMessage?: string;
}

/**
 * Transport contract for the external Anoma Transfer Backend (RISC0 prover + relayer).
 * Note: `@anomaorg/anoma-app-sdk@2.0.1` removed `TransferBackendClient`; VEIL
 * binds the HTTP client here without simulating proofs or transactions locally.
 */
export interface TransferBackendTransport {
  fetchSupportedChains(): Promise<SupportedChainConfig[]>;
  submitTransfer(parameters: Parameters, network?: string): Promise<{ uuid: string }>;
  getTransactionStatus(uuid: string): Promise<BackendTransactionStatus>;
}

export interface ShieldedRecipientInput {
  payAddress: string;
  quantity: bigint;
  token: TokenRegistry;
}

export interface PreparedTransfer {
  parameters: Parameters;
  recipientCount: number;
  consumedResourceCount: number;
  createdResourceCount: number;
}

function validateTransferInputs(recipients: ShieldedRecipientInput[]): void {
  if (recipients.length === 0) {
    throw new ValidationError("At least one recipient is required");
  }
  for (const r of recipients) {
    if (r.quantity <= 0n) {
      throw new ValidationError("Transfer quantity must be greater than zero");
    }
  }
}

/**
 * Builds and signs an authorized single-recipient or multi-recipient shielded transfer
 * `Parameters` payload using the real Anoma SDK (`TransferBuilder`, `ParametersDraftResolver`,
 * `PayloadBuilder`).
 */
export async function prepareMultiRecipientTransfer(input: {
  keyring: UserKeyring;
  chain: SupportedChainConfig;
  userResources: AppResource[];
  recipients: ShieldedRecipientInput[];
}): Promise<PreparedTransfer> {
  assertAnomaInitialized();
  validateTransferInputs(input.recipients);

  const builder = await TransferBuilder.init(input.chain.transferLogicVerifyingKey);
  const senderPublicKeys = getPublicKeys(input.keyring);

  const resolver = new ParametersDraftResolver(
    builder,
    senderPublicKeys,
    input.keyring.nullifierKeyPair.nk,
    input.chain
  );

  for (const recipient of input.recipients) {
    const receiverPublicKeys = parsePayAddress(recipient.payAddress);
    resolver.addReceiver({
      type: "AnomaAddress",
      userPublicKeys: receiverPublicKeys,
      quantity: recipient.quantity,
      token: recipient.token,
    });
  }

  let parameters: Parameters;
  try {
    const resolved = resolver.build(input.userResources);
    parameters = new PayloadBuilder(resolved)
      .withAuthorization(input.keyring.authorityKeyPair.privateKey)
      .build();
  } catch (error) {
    throw new AnomaSdkError(
      error instanceof Error ? error.message : "Failed to prepare shielded transfer",
      error
    );
  }

  const consumedResourceCount = parameters.resources.filter((r) => "consumed" in r).length;
  const createdResourceCount = parameters.resources.filter((r) => "created" in r).length;

  return {
    parameters,
    recipientCount: input.recipients.length,
    consumedResourceCount,
    createdResourceCount,
  };
}

/** Prepares a single-recipient shielded transfer via {@link prepareMultiRecipientTransfer}. */
export async function prepareShieldedTransfer(input: {
  keyring: UserKeyring;
  chain: SupportedChainConfig;
  userResources: AppResource[];
  recipient: ShieldedRecipientInput;
}): Promise<PreparedTransfer> {
  return prepareMultiRecipientTransfer({
    keyring: input.keyring,
    chain: input.chain,
    userResources: input.userResources,
    recipients: [input.recipient],
  });
}

export async function submitPreparedTransfer(input: {
  backend: TransferBackendTransport;
  parameters: Parameters;
}): Promise<{ uuid: string }> {
  return input.backend.submitTransfer(input.parameters);
}

export async function pollTransactionStatus(input: {
  backend: TransferBackendTransport;
  uuid: string;
}): Promise<BackendTransactionStatus> {
  return input.backend.getTransactionStatus(input.uuid);
}
