import { createFreshKeyring, getPayAddress, serializeKeyring } from "@veil/anoma";
import { veilColors, veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ErrorState } from "../components/ErrorState";
import { ScreenContainer } from "../components/ScreenContainer";
import { VeilButton } from "../components/VeilButton";
import { useWalletStore } from "../providers/walletStore";
import {
  expoSecureKeyringStorage,
  isBiometricAuthAvailable,
} from "../services/secureKeyringStorage";

export default function WalletOnboardingScreen() {
  const router = useRouter();
  const { setUnlocked, payAddress } = useWalletStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateWallet = async () => {
    setLoading(true);
    setError(null);
    try {
      const keyring = createFreshKeyring();
      const address = getPayAddress(keyring);
      const serialized = JSON.stringify(serializeKeyring(keyring));
      await expoSecureKeyringStorage.writeSerializedKeyring(serialized);
      setUnlocked(true, address);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create and secure local Anoma keyring."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCheckBiometrics = async () => {
    const available = await isBiometricAuthAvailable();
    if (!available) {
      setError("Device biometrics are not enrolled. Device passcode protection will be used.");
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>NON-CUSTODIAL KEYRING</Text>
        <Text style={styles.title}>Shielded Wallet Setup</Text>
        <Text style={styles.body}>
          VEIL generates your Anoma authority, encryption, discovery, and nullifier keys locally
          and stores them in hardware-backed Keychain / Keystore storage.
        </Text>
      </View>

      {error ? <ErrorState message={error} /> : null}

      {payAddress ? (
        <View style={styles.addressCard}>
          <Text style={styles.eyebrow}>YOUR ANOMA PAY ADDRESS</Text>
          <Text selectable style={styles.addressText}>
            {payAddress}
          </Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <VeilButton
          label={payAddress ? "Regenerate Local Keyring" : "Generate Shielded Keyring"}
          loading={loading}
          onPress={() => void handleCreateWallet()}
        />
        <VeilButton
          label="Verify Biometric Protection"
          variant="secondary"
          onPress={() => void handleCheckBiometrics()}
        />
        <VeilButton label="Back to Dashboard" variant="ghost" onPress={() => router.back()} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: veilSpacing.xs,
  },
  eyebrow: {
    ...veilTypography.micro,
    color: veilColors.accent,
  },
  title: {
    ...veilTypography.title,
    color: veilColors.textPrimary,
  },
  body: {
    ...veilTypography.body,
    color: veilColors.textSecondary,
  },
  addressCard: {
    backgroundColor: veilColors.surface,
    borderRadius: veilRadii.lg,
    borderWidth: 1,
    borderColor: veilColors.border,
    padding: veilSpacing.lg,
    gap: veilSpacing.xs,
  },
  addressText: {
    ...veilTypography.caption,
    color: veilColors.textPrimary,
  },
  actions: {
    gap: veilSpacing.sm,
  },
});
