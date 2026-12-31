import {
  createFreshKeyring,
  getPayAddress,
  restoreKeyring,
  serializeKeyring,
  verifyArmBindingsHealth,
} from "@veil/anoma";
import { veilSpacing, veilTypography } from "@veil/ui";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ErrorState } from "../components/ErrorState";
import { ScreenContainer } from "../components/ScreenContainer";
import { VeilBadge } from "../components/VeilBadge";
import { VeilButton } from "../components/VeilButton";
import { VeilCard } from "../components/VeilCard";
import { VeilHeader } from "../components/VeilHeader";
import { VeilInput } from "../components/VeilInput";
import { VeilModal } from "../components/VeilModal";
import { useVeilTheme } from "../providers/themeStore";
import { useVeilServices } from "../providers/veilServices";
import { useWalletStore } from "../providers/walletStore";
import {
  expoSecureKeyringStorage,
  isBiometricAuthAvailable,
} from "../services/secureKeyringStorage";

export default function OnboardingScreen() {
  const router = useRouter();
  const theme = useVeilTheme();
  const { setSessionKeyring } = useVeilServices();
  const { setSdkReady, setUnlocked } = useWalletStore();

  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restorePayload, setRestorePayload] = useState("");

  useEffect(() => {
    let active = true;
    const checkEnvironment = async () => {
      try {
        const [health, bio] = await Promise.all([
          verifyArmBindingsHealth(),
          isBiometricAuthAvailable(),
        ]);
        if (!active) return;
        setBiometricAvailable(bio);
        setSdkReady(health.initialized && health.bindingsReady);
      } catch {
        if (!active) return;
        setSdkReady(false);
      }
    };
    void checkEnvironment();
    return () => {
      active = false;
    };
  }, [setSdkReady]);

  const handleCreateWallet = async () => {
    setBusy(true);
    setError(null);
    try {
      const keyring = createFreshKeyring();
      await expoSecureKeyringStorage.writeSerializedKeyring(
        JSON.stringify(serializeKeyring(keyring)),
      );
      const addr = getPayAddress(keyring);
      setSessionKeyring(keyring);
      setUnlocked(true, addr);
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not set up your private vault.");
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockExisting = async () => {
    setBusy(true);
    setError(null);
    try {
      const raw = await expoSecureKeyringStorage.readSerializedKeyring();
      if (!raw) {
        setError(
          "No saved vault was found on this device yet. Create a new private account or restore from a backup.",
        );
        return;
      }
      const keyring = restoreKeyring(JSON.parse(raw));
      const addr = getPayAddress(keyring);
      setSessionKeyring(keyring);
      setUnlocked(true, addr);
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unlock your saved vault.");
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreBackup = async () => {
    const trimmed = restorePayload.trim();
    if (!trimmed) {
      setError("Paste your recovery backup code to restore.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const keyring = restoreKeyring(JSON.parse(trimmed));
      await expoSecureKeyringStorage.writeSerializedKeyring(
        JSON.stringify(serializeKeyring(keyring)),
      );
      const addr = getPayAddress(keyring);
      setSessionKeyring(keyring);
      setUnlocked(true, addr);
      setRestoreOpen(false);
      setRestorePayload("");
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid recovery backup format.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer>
      <VeilHeader showBack showShieldStatus={false} />

      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <VeilBadge
            label={biometricAvailable ? "Face ID / Touch ID Ready" : "Device Passcode Protected"}
            tone="shielded"
            dot
          />
        </View>
        <Text style={[styles.title, { color: theme.onSurface }]}>
          Protect your private balance
        </Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          Your security vault lives strictly on this phone, protected by your device lock. Not even
          VEIL can view your balances or activity.
        </Text>
      </View>

      {error ? <ErrorState title="Unable to continue" message={error} /> : null}

      <VeilCard variant="elevated">
        <View style={styles.stack}>
          <VeilButton
            label="Enable Private Account"
            loading={busy}
            onPress={() => {
              void handleCreateWallet();
            }}
          />
          <VeilButton
            label="Unlock Existing Vault"
            variant="secondary"
            loading={busy}
            onPress={() => {
              void handleUnlockExisting();
            }}
          />
          <VeilButton
            label="Restore from recovery backup"
            variant="ghost"
            size="sm"
            onPress={() => setRestoreOpen(true)}
          />
        </View>
      </VeilCard>

      <VeilCard variant="outlined">
        <Text style={[styles.cardTitle, { color: theme.onSurface }]}>Built-in privacy</Text>
        <View style={styles.eduList}>
          <View style={styles.eduItem}>
            <Text style={[styles.eduHead, { color: theme.onSurface }]}>
              1. Protected on this device
            </Text>
            <Text style={[styles.eduCopy, { color: theme.onSurfaceVariant }]}>
              Your signing credentials stay inside Apple Keychain / Android Keystore and are never
              uploaded to cloud servers.
            </Text>
          </View>
          <View style={styles.eduItem}>
            <Text style={[styles.eduHead, { color: theme.onSurface }]}>
              2. Private group splits
            </Text>
            <Text style={[styles.eduCopy, { color: theme.onSurfaceVariant }]}>
              Friends in your group only see your participation status, never your total account
              balance.
            </Text>
          </View>
          <View style={styles.eduItem}>
            <Text style={[styles.eduHead, { color: theme.onSurface }]}>
              3. Recovery is in your hands
            </Text>
            <Text style={[styles.eduCopy, { color: theme.onSurfaceVariant }]}>
              You can export your encrypted recovery backup anytime inside Settings before changing
              phones.
            </Text>
          </View>
        </View>
      </VeilCard>

      <VeilModal
        visible={restoreOpen}
        title="Restore Recovery Backup"
        onClose={() => setRestoreOpen(false)}
      >
        <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
          Paste your recovery backup below. It stays stored exclusively in secure hardware on this
          device.
        </Text>
        <VeilInput
          label="Recovery backup"
          placeholder="{ ... }"
          multiline
          value={restorePayload}
          onChangeText={setRestorePayload}
        />
        <VeilButton
          label="Restore Private Account"
          loading={busy}
          onPress={() => {
            void handleRestoreBackup();
          }}
        />
      </VeilModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: veilSpacing.sm,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: veilSpacing.sm,
  },
  title: {
    ...veilTypography.headlineLgMobile,
  },
  subtitle: {
    ...veilTypography.bodyLg,
  },
  cardTitle: {
    ...veilTypography.titleLg,
  },
  cardBody: {
    ...veilTypography.body,
  },
  stack: {
    gap: veilSpacing.sm,
  },
  eduList: {
    gap: veilSpacing.md,
  },
  eduItem: {
    gap: 2,
  },
  eduHead: {
    ...veilTypography.headline,
  },
  eduCopy: {
    ...veilTypography.caption,
  },
});
