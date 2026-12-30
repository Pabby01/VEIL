import type { KeyringStorageProvider } from "@veil/anoma";
import { createLogger } from "@veil/shared";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";

const KEYRING_STORAGE_KEY = "veil.anoma.keyring.v1";
const logger = createLogger("mobile:secure-storage");

/**
 * Hardware-backed local keyring storage using iOS Keychain / Android Keystore.
 * Never persists wallet material in AsyncStorage or unencrypted files.
 */
export const expoSecureKeyringStorage: KeyringStorageProvider = {
  async readSerializedKeyring(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(KEYRING_STORAGE_KEY, {
        requireAuthentication: true,
        authenticationPrompt: "Unlock your VEIL shielded wallet",
      });
    } catch (error) {
      logger.warn("SecureStore keyring read failed", {
        reason: error instanceof Error ? error.message : "unknown",
      });
      throw error;
    }
  },

  async writeSerializedKeyring(serialized: string): Promise<void> {
    await SecureStore.setItemAsync(KEYRING_STORAGE_KEY, serialized, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      requireAuthentication: true,
      authenticationPrompt: "Protect your VEIL shielded wallet",
    });
  },

  async deleteSerializedKeyring(): Promise<void> {
    await SecureStore.deleteItemAsync(KEYRING_STORAGE_KEY);
  },
};

export async function isBiometricAuthAvailable(): Promise<boolean> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  if (!hasHardware) return false;
  return LocalAuthentication.isEnrolledAsync();
}
