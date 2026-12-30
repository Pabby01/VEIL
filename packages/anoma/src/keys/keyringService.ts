import {
  aesDecrypt,
  aesEncrypt,
  createUserKeyring,
  createUserKeyringFromIkm,
  fromUserKeyringJson,
  toUserKeyringJson,
  type UserKeyring,
  type UserKeyringJson,
} from "@anomaorg/anoma-app-sdk";
import { stringToBytes } from "@anomaorg/anoma-app-sdk/primitives";
import { AnomaSdkError, ValidationError } from "@veil/shared";
import { z } from "zod";

const hexStringSchema = z.string().regex(/^0x[0-9a-fA-F]+$/, "Expected 0x-prefixed hex");

export const userKeyringJsonSchema = z.object({
  authorityKeyPair: z.record(z.string(), hexStringSchema),
  discoveryKeyPair: z.record(z.string(), hexStringSchema),
  encryptionKeyPair: z.record(z.string(), hexStringSchema),
  nullifierKeyPair: z.record(z.string(), hexStringSchema),
  storageKey: hexStringSchema,
});

/**
 * Platform-specific secure storage adapter (e.g. Expo SecureStore on iOS/Android).
 * Never implement this with AsyncStorage or plaintext localStorage.
 */
export interface KeyringStorageProvider {
  readSerializedKeyring(): Promise<string | null>;
  writeSerializedKeyring(serialized: string): Promise<void>;
  deleteSerializedKeyring(): Promise<void>;
}

/** Creates a fresh random Anoma {@link UserKeyring}. */
export function createFreshKeyring(): UserKeyring {
  try {
    return createUserKeyring();
  } catch (error) {
    throw new AnomaSdkError("Failed to create Anoma keyring", error);
  }
}

/** Deterministically derives an Anoma {@link UserKeyring} from input key material and salt. */
export function deriveKeyringFromIkm(
  ikm: Uint8Array<ArrayBuffer> | string,
  salt: string
): UserKeyring {
  if (!salt.trim()) {
    throw new ValidationError("Keyring derivation salt must not be empty");
  }
  const bytes = typeof ikm === "string" ? stringToBytes(ikm) : ikm;
  if (bytes.byteLength < 16) {
    throw new ValidationError("Input key material must be at least 16 bytes");
  }
  try {
    return createUserKeyringFromIkm(bytes, salt);
  } catch (error) {
    throw new AnomaSdkError("Failed to derive keyring from IKM", error);
  }
}

export function serializeKeyring(keyring: UserKeyring): UserKeyringJson {
  return toUserKeyringJson(keyring);
}

export function restoreKeyring(raw: unknown): UserKeyring {
  const parsed = userKeyringJsonSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError("Invalid serialized keyring payload", {
      issues: parsed.error.issues,
    });
  }
  try {
    return fromUserKeyringJson(parsed.data as UserKeyringJson);
  } catch (error) {
    throw new AnomaSdkError("Failed to restore keyring from JSON", error);
  }
}

export async function encryptKeyringForStorage(
  keyring: UserKeyring,
  wrappingKey: Uint8Array<ArrayBuffer>
): Promise<string> {
  const serialized = JSON.stringify(serializeKeyring(keyring));
  return aesEncrypt(wrappingKey, serialized);
}

export async function decryptKeyringFromStorage(
  encryptedPayload: string,
  wrappingKey: Uint8Array<ArrayBuffer>
): Promise<UserKeyring> {
  const jsonText = await aesDecrypt(wrappingKey, encryptedPayload);
  return restoreKeyring(JSON.parse(jsonText));
}
