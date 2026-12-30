import {
  decodePayAddress,
  encodePayAddress,
  extractUserPublicKeys,
  getPayAddressFromKeyring,
  isValidPayAddress,
  type PayAddress,
  type UserKeyring,
  type UserPublicKeys,
} from "@anomaorg/anoma-app-sdk";
import { ValidationError } from "@veil/shared";

export function getPayAddress(keyring: UserKeyring): PayAddress {
  return getPayAddressFromKeyring(keyring);
}

export function getPublicKeys(keyring: UserKeyring): UserPublicKeys {
  return extractUserPublicKeys(keyring);
}

export function formatPayAddress(publicKeys: UserPublicKeys): PayAddress {
  return encodePayAddress(publicKeys);
}

export function validatePayAddress(address: string): boolean {
  return isValidPayAddress(address);
}

export function parsePayAddress(address: string): UserPublicKeys {
  try {
    return decodePayAddress(address);
  } catch (error) {
    throw new ValidationError(
      error instanceof Error ? error.message : "Invalid Anoma Pay Address",
      undefined,
      error
    );
  }
}
