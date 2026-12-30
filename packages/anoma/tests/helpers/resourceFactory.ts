import {
  AuthorityVerifyingKey,
  Digest,
  NullifierKeyCommitment,
  randomBytes,
  Resource,
  type AppResource,
  type TokenRegistry,
} from "@anomaorg/anoma-app-sdk";
import * as anomaSdk from "@anomaorg/anoma-app-sdk";
import { toHex } from "@anomaorg/anoma-app-sdk/primitives";
import type { Address } from "viem";

export function makeOwnedAppResource(input: {
  quantity: bigint;
  logicVerifyingKey: string;
  forwarderAddress: Address;
  token: TokenRegistry;
  nkCommitmentBytes: Uint8Array;
  authorityPublicKey: Uint8Array;
  encryptionPublicKey: Uint8Array;
  chainId?: number;
  network?: string;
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
    new NullifierKeyCommitment(input.nkCommitmentBytes)
  );
  return {
    ...resource.encode(),
    chainId: input.chainId ?? 97,
    network: input.network ?? "bsc-testnet",
    erc20TokenAddress: input.token.address,
    forwarder: input.forwarderAddress,
  };
}
