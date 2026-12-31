import {
  createFreshKeyring,
  getPayAddress,
  restoreKeyring,
  serializeKeyring,
  verifyArmBindingsHealth,
} from "@veil/anoma";
import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ErrorState } from "../components/ErrorState";
import { HonestyBanner } from "../components/HonestyBanner";
import { ScreenContainer } from "../components/ScreenContainer";
import { VeilBadge } from "../components/VeilBadge";
import { VeilButton } from "../components/VeilButton";
import { VeilCard } from "../components/VeilCard";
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
  const { setSessionKeyring, getSessionKeyring } = useVeilServices();
  const { payAddress, unlocked, setSdkReady, setUnlocked } = useWalletStore();

  const [armHealthy, setArmHealthy] = useState<boolean | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState<boolean>(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [restorePayload, setRestorePayload] = useState("");
  const [revealedBackup, setRevealedBackup] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const checkEnvironment = async () => {
      try {
        const health = await verifyArmBindingsHealth();
        const bio = await isBiometricAuthAvailable();
        if (!active) return;
        const ok = health.initialized && health.bindingsReady;
        setArmHealthy(ok);
        setBiometricAvailable(bio);
        setSdkReady(ok);
      } catch (err) {
        if (!active) return;
        setArmHealthy(false);
        setSdkReady(false);
        setError(err instanceof Error ? err.message : "ARM binding check failed.");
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
      const serialized = JSON.stringify(serializeKeyring(keyring));
      await expoSecureKeyringStorage.writeSerializedKeyring(serialized);
      const addr = getPayAddress(keyring);
      setSessionKeyring(keyring);
      setUnlocked(true, addr);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to initialize shielded keyring.");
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
          "No saved keyring was found on this device. Create a new wallet or restore a backup.",
        );
        return;
      }
      const keyring = restoreKeyring(JSON.parse(raw));
      const addr = getPayAddress(keyring);
      setSessionKeyring(keyring);
      setUnlocked(true, addr);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unlock stored keyring.");
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreBackup = async () => {
    const trimmed = restorePayload.trim();
    if (!trimmed) {
      setError("Paste your serialized Anoma keyring backup payload.");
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid keyring backup payload.");
    } finally {
      setBusy(false);
    }
  };

  const handleOpenBackup = async () => {
    const current = await getSessionKeyring();
    if (!current) {
      setError("Unlock or create a keyring first to view recovery backup data.");
      return;
    }
    setRevealedBackup(JSON.stringify(serializeKeyring(current), null, 2));
    setBackupOpen(true);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <VeilBadge
            label={
              armHealthy === null
                ? "Checking ARM"
                : armHealthy
                  ? "ARM Native Ready"
                  : "ARM Fallback / Unverified"
            }
            tone={armHealthy ? "shielded" : "warning"}
            dot
          />
          <VeilBadge
            label={biometricAvailable ? "Biometrics Enrolled" : "Device Passcode"}
            tone="neutral"
          />
        </View>
        <Text style={[styles.title, { color: theme.onSurface }]}>
          Set up your shielded wallet
        </Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          Your Anoma keyring controls shielded Pay Addresses and zero-knowledge proofs. It lives
          only inside hardware-backed device storage.
        </Text>
      </View>

      <HonestyBanner />

      {error ? <ErrorState title="Wallet setup notice" message={error} /> : null}

      {unlocked && payAddress ? (
        <VeilCard variant="hero">
          <VeilBadge label="Keyring Unlocked on Device" tone="shielded" dot />
          <Text style={[styles.heroLabel, { color: theme.outline }]}>
            YOUR SHIELDED PAY ADDRESS
          </Text>
          <Text style={[styles.payAddress, { color: theme.onHeroCard }]} selectable>
            {payAddress}
          </Text>
          <View style={styles.heroActions}>
            <VeilButton
              label="Enter VEIL Dashboard"
              variant="heroInverse"
              onPress={() => router.replace("/(tabs)")}
            />
            <VeilButton
              label="Recovery Backup Info"
              variant="secondary"
              size="sm"
              onPress={() => {
                void handleOpenBackup();
              }}
            />
          </View>
        </VeilCard>
      ) : (
        <VeilCard variant="elevated">
          <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
            Choose how to initialize
          </Text>
          <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
            Create a fresh non-custodial Anoma keyring or unlock one already stored in{" "}
            {biometricAvailable ? "Secure Enclave / Keystore" : "device SecureStore"}.
          </Text>
          <View style={styles.stack}>
            <VeilButton
              label="Create Shielded Wallet"
              loading={busy}
              onPress={() => {
                void handleCreateWallet();
              }}
            />
            <VeilButton
              label="Unlock Saved Keyring"
              variant="secondary"
              loading={busy}
              onPress={() => {
                void handleUnlockExisting();
              }}
            />
            <VeilButton
              label="Restore from Keyring Backup"
              variant="ghost"
              size="sm"
              onPress={() => setRestoreOpen(true)}
            />
          </View>
        </VeilCard>
      )}

      <VeilCard variant="outlined">
        <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
          How VEIL protects your privacy
        </Text>
        <View style={styles.eduList}>
          <View style={styles.eduItem}>
            <Text style={[styles.eduHead, { color: theme.onSurface }]}>
              1. Non-custodial device keys
            </Text>
            <Text style={[styles.eduCopy, { color: theme.onSurfaceVariant }]}>
              Private keys and nullifier secrets are never sent to Supabase or WhatsApp.
            </Text>
          </View>
          <View style={styles.eduItem}>
            <Text style={[styles.eduHead, { color: theme.onSurface }]}>
              2. Private group contributions
            </Text>
            <Text style={[styles.eduCopy, { color: theme.onSurfaceVariant }]}>
              Group peers only see membership and self-attestation progress, not private balances.
            </Text>
          </View>
          <View style={styles.eduItem}>
            <Text style={[styles.eduHead, { color: theme.onSurface }]}>
              3. Manual recovery responsibility
            </Text>
            <Text style={[styles.eduCopy, { color: theme.onSurfaceVariant }]}>
              Back up your serialized keyring offline if switching phones; VEIL cannot reset keys.
            </Text>
          </View>
        </View>
      </VeilCard>

      <VeilModal
        visible={restoreOpen}
        title="Restore Anoma Keyring"
        onClose={() => setRestoreOpen(false)}
      >
        <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
          Paste a verified serialized keyring export. Keys stay strictly inside SecureStore on this
          device.
        </Text>
        <VeilInput
          label="Serialized keyring payload"
          placeholder="{ ... }"
          multiline
          value={restorePayload}
          onChangeText={setRestorePayload}
        />
        <VeilButton
          label="Verify & Restore Keyring"
          loading={busy}
          onPress={() => {
            void handleRestoreBackup();
          }}
        />
      </VeilModal>

      <VeilModal
        visible={backupOpen}
        title="Offline Recovery Backup"
        onClose={() => {
          setBackupOpen(false);
          setRevealedBackup(null);
        }}
      >
        <Text style={[styles.cardBody, { color: theme.warning }]}>
          Keep this serialized keyring strictly offline. Anyone holding it can spend your shielded
          notes.
        </Text>
        <View
          style={[
            styles.backupBox,
            { backgroundColor: theme.surface, borderColor: theme.outlineVariant },
          ]}
        >
          <Text style={[styles.backupText, { color: theme.onSurface }]} selectable>
            {revealedBackup ?? ""}
          </Text>
        </View>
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
    ...veilTypography.title,
  },
  subtitle: {
    ...veilTypography.body,
  },
  heroLabel: {
    ...veilTypography.micro,
    letterSpacing: 1,
  },
  payAddress: {
    ...veilTypography.monoSm,
  },
  heroActions: {
    marginTop: veilSpacing.sm,
    gap: veilSpacing.sm,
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
  backupBox: {
    borderWidth: 1,
    borderRadius: veilRadii.md,
    padding: veilSpacing.md,
  },
  backupText: {
    ...veilTypography.monoSm,
  },
});
