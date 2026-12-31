import { useQuery } from "@tanstack/react-query";
import { serializeKeyring } from "@veil/anoma";
import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { HonestyBanner } from "../components/HonestyBanner";
import { ScreenContainer } from "../components/ScreenContainer";
import { VeilAvatar } from "../components/VeilAvatar";
import { VeilBadge } from "../components/VeilBadge";
import { VeilButton } from "../components/VeilButton";
import { VeilCard } from "../components/VeilCard";
import { VeilHeader } from "../components/VeilHeader";
import { VeilModal } from "../components/VeilModal";
import { useThemePreferencesStore, useVeilTheme } from "../providers/themeStore";
import { useVeilServices } from "../providers/veilServices";
import { useWalletStore } from "../providers/walletStore";

export default function SettingsScreen() {
  const router = useRouter();
  const theme = useVeilTheme();
  const mode = useThemePreferencesStore((s) => s.themeMode);
  const toggleThemeMode = useThemePreferencesStore((s) => s.toggleThemeMode);
  const { dataStore, getSessionKeyring, setSessionKeyring } = useVeilServices();
  const { payAddress, unlocked, lockSession } = useWalletStore();
  const {
    hideBalancesOnLaunch,
    biometricLockEnabled,
    notifyGroupInvites,
    notifyPaymentReminders,
    notifySettlementUpdates,
    setHideBalancesOnLaunch,
    setBiometricLockEnabled,
    setNotificationPreference,
  } = useThemePreferencesStore();

  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [backupJson, setBackupJson] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const session = await dataStore.auth.getSession();
      const profile = session ? await dataStore.profiles.getProfile(session.userId) : null;
      return { session, profile };
    },
  });

  const displayName =
    sessionQuery.data?.profile?.displayName ??
    sessionQuery.data?.session?.email ??
    "VEIL Member";

  const handleOpenRecovery = async () => {
    const keyring = await getSessionKeyring();
    setBackupJson(keyring ? JSON.stringify(serializeKeyring(keyring), null, 2) : null);
    setRecoveryOpen(true);
  };

  const handleLockWallet = () => {
    setSessionKeyring(null);
    lockSession();
    router.replace("/onboarding");
  };

  const handleSignOut = async () => {
    await dataStore.auth.signOut();
    setSessionKeyring(null);
    lockSession();
    router.replace("/auth");
  };

  return (
    <ScreenContainer>
      <VeilHeader title="Profile & Security" subtitle="Wallet, privacy & alerts" showBack />

      <HonestyBanner compact />

      <VeilCard variant="elevated">
        <View style={styles.profileRow}>
          <VeilAvatar name={displayName} size={52} shieldedDot />
          <View style={styles.flexOne}>
            <Text style={[styles.name, { color: theme.onSurface }]}>{displayName}</Text>
            <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
              {sessionQuery.data?.session?.email ?? "Local Preview Account"}
            </Text>
            <View style={styles.badgeLine}>
              <VeilBadge
                label={unlocked ? "Device Keyring Unlocked" : "Keyring Locked"}
                tone={unlocked ? "shielded" : "warning"}
                dot
              />
            </View>
          </View>
        </View>

        <View
          style={[
            styles.addressBox,
            { backgroundColor: theme.surface, borderColor: theme.outlineVariant },
          ]}
        >
          <Text style={[styles.overline, { color: theme.outline }]}>SHIELDED PAY ADDRESS</Text>
          <Text style={[styles.mono, { color: theme.onSurface }]} selectable>
            {payAddress ?? "Not unlocked yet — tap Wallet Setup below"}
          </Text>
        </View>
      </VeilCard>

      <VeilCard variant="outlined">
        <Text style={[styles.sectionHead, { color: theme.onSurface }]}>Appearance</Text>
        <View style={styles.toggleRow}>
          <View style={styles.flexOne}>
            <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
              {mode === "dark" ? "Obsidian Vault (Dark)" : "Kinetic Daylight (Light)"}
            </Text>
            <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
              Switch between Stitch high-contrast dark & light palettes
            </Text>
          </View>
          <Pressable
            onPress={toggleThemeMode}
            style={[
              styles.themeBtn,
              { backgroundColor: theme.primaryContainer, borderColor: theme.primary },
            ]}
          >
            <Text style={[styles.themeBtnText, { color: theme.onPrimaryContainer }]}>
              {mode === "dark" ? "Light Mode" : "Dark Mode"}
            </Text>
          </Pressable>
        </View>
      </VeilCard>

      <VeilCard variant="outlined">
        <Text style={[styles.sectionHead, { color: theme.onSurface }]}>
          Privacy & Wallet Security
        </Text>

        <View style={styles.toggleRow}>
          <View style={styles.flexOne}>
            <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
              Hide balances on launch
            </Text>
            <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
              Mask shielded amounts in shoulder-surfing environments
            </Text>
          </View>
          <Switch value={hideBalancesOnLaunch} onValueChange={setHideBalancesOnLaunch} />
        </View>

        <View style={styles.toggleRow}>
          <View style={styles.flexOne}>
            <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
              Require biometric authorization
            </Text>
            <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
              Prompt Face ID / Touch ID / BiometricPrompt before payment execution
            </Text>
          </View>
          <Switch value={biometricLockEnabled} onValueChange={setBiometricLockEnabled} />
        </View>

        <View style={styles.btnStack}>
          <VeilButton
            label="Recovery Backup Information"
            variant="secondary"
            size="sm"
            onPress={() => {
              void handleOpenRecovery();
            }}
          />
          <VeilButton
            label="Wallet Setup & Diagnostics"
            variant="secondary"
            size="sm"
            onPress={() => router.push("/onboarding")}
          />
        </View>
      </VeilCard>

      <VeilCard variant="outlined">
        <Text style={[styles.sectionHead, { color: theme.onSurface }]}>Notifications</Text>
        {(
          [
            {
              key: "notifyGroupInvites",
              title: "Group invitations",
              value: notifyGroupInvites,
            },
            {
              key: "notifyPaymentReminders",
              title: "Payment & split reminders",
              value: notifyPaymentReminders,
            },
            {
              key: "notifySettlementUpdates",
              title: "Settlement completions",
              value: notifySettlementUpdates,
            },
          ] as const
        ).map((pref) => (
          <View key={pref.key} style={styles.toggleRow}>
            <Text style={[styles.rowTitle, { color: theme.onSurface }]}>{pref.title}</Text>
            <Switch
              value={pref.value}
              onValueChange={(next) => setNotificationPreference(pref.key, next)}
            />
          </View>
        ))}
      </VeilCard>

      <View style={styles.btnStack}>
        <VeilButton label="Lock Wallet Session" variant="secondary" onPress={handleLockWallet} />
        <VeilButton
          label="Sign Out of Account"
          variant="ghost"
          onPress={() => {
            void handleSignOut();
          }}
        />
      </View>

      <VeilModal
        visible={recoveryOpen}
        title="Keyring Recovery Backup"
        onClose={() => {
          setRecoveryOpen(false);
          setBackupJson(null);
        }}
      >
        <Text style={[styles.caption, { color: theme.warning }]}>
          Never store your serialized keyring in cloud drives or WhatsApp chats.
        </Text>
        {backupJson ? (
          <View
            style={[
              styles.addressBox,
              { backgroundColor: theme.surface, borderColor: theme.outlineVariant },
            ]}
          >
            <Text style={[styles.mono, { color: theme.onSurface }]} selectable>
              {backupJson}
            </Text>
          </View>
        ) : (
          <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
            Unlock your keyring first via Wallet Setup to inspect its offline recovery payload.
          </Text>
        )}
      </VeilModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: veilSpacing.md,
  },
  flexOne: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...veilTypography.titleLg,
  },
  caption: {
    ...veilTypography.caption,
  },
  badgeLine: {
    marginTop: 4,
    alignItems: "flex-start",
  },
  addressBox: {
    borderWidth: 1,
    borderRadius: veilRadii.md,
    padding: veilSpacing.md,
    gap: 4,
  },
  overline: {
    ...veilTypography.micro,
    letterSpacing: 1,
  },
  mono: {
    ...veilTypography.monoSm,
  },
  sectionHead: {
    ...veilTypography.titleLg,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: veilSpacing.md,
  },
  rowTitle: {
    ...veilTypography.headline,
  },
  themeBtn: {
    borderWidth: 1,
    borderRadius: veilRadii.pill,
    paddingHorizontal: veilSpacing.md,
    paddingVertical: veilSpacing.xs + 2,
  },
  themeBtnText: {
    ...veilTypography.caption,
    fontWeight: "700",
  },
  btnStack: {
    gap: veilSpacing.sm,
  },
});
