import { useQuery, useQueryClient } from "@tanstack/react-query";
import { serializeKeyring } from "@veil/anoma";
import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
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
  const queryClient = useQueryClient();
  const theme = useVeilTheme();
  const mode = useThemePreferencesStore((s) => s.themeMode);
  const toggleThemeMode = useThemePreferencesStore((s) => s.toggleThemeMode);
  const { dataStore, paymentGateway, getSessionKeyring, setSessionKeyring } = useVeilServices();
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
    sessionQuery.data?.profile?.displayName ?? sessionQuery.data?.session?.email ?? "Member";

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
    await queryClient.invalidateQueries({ queryKey: ["session"] });
    router.replace("/auth");
  };

  return (
    <ScreenContainer>
      <VeilHeader title="Account & Security" subtitle="Privacy, notifications & backup" showBack />

      <VeilCard variant="elevated">
        <View style={styles.profileRow}>
          <VeilAvatar name={displayName} size={52} shieldedDot />
          <View style={styles.flexOne}>
            <Text style={[styles.name, { color: theme.onSurface }]}>{displayName}</Text>
            <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
              {sessionQuery.data?.session?.email ?? "Not signed in"}
            </Text>
            <View style={styles.badgeLine}>
              <VeilBadge
                label={unlocked ? "Vault Unlocked" : "Vault Locked"}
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
          <Text style={[styles.overline, { color: theme.outline }]}>MY VEIL ID</Text>
          <Text style={[styles.mono, { color: theme.onSurface }]} selectable>
            {payAddress ?? "Unlock your private vault to generate your VEIL ID"}
          </Text>
        </View>
      </VeilCard>

      <VeilCard variant="outlined">
        <Text style={[styles.sectionHead, { color: theme.onSurface }]}>Appearance</Text>
        <View style={styles.toggleRow}>
          <View style={styles.flexOne}>
            <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
              {mode === "dark" ? "Obsidian Dark" : "Daylight Light"}
            </Text>
            <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
              Switch color appearance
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
              {mode === "dark" ? "Use Light" : "Use Dark"}
            </Text>
          </Pressable>
        </View>
      </VeilCard>

      <VeilCard variant="outlined">
        <Text style={[styles.sectionHead, { color: theme.onSurface }]}>Privacy & Security</Text>

        <View style={styles.toggleRow}>
          <View style={styles.flexOne}>
            <Text style={[styles.rowTitle, { color: theme.onSurface }]}>Hide balance by default</Text>
            <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
              Mask amounts when opening VEIL
            </Text>
          </View>
          <Switch value={hideBalancesOnLaunch} onValueChange={setHideBalancesOnLaunch} />
        </View>

        <View style={styles.toggleRow}>
          <View style={styles.flexOne}>
            <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
              Require Face ID / Passcode
            </Text>
            <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
              Confirm identity before sending payments
            </Text>
          </View>
          <Switch value={biometricLockEnabled} onValueChange={setBiometricLockEnabled} />
        </View>

        <View style={styles.btnStack}>
          <VeilButton
            label="View Recovery Backup"
            variant="secondary"
            size="sm"
            onPress={() => {
              void handleOpenRecovery();
            }}
          />
          <VeilButton
            label="Vault Settings"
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
              title: "Split payment reminders",
              value: notifyPaymentReminders,
            },
            {
              key: "notifySettlementUpdates",
              title: "Completed settlements",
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

      <VeilCard variant="outlined">
        <Text style={[styles.sectionHead, { color: theme.onSurface }]}>Connection Status</Text>
        <View style={styles.statusRow}>
          <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>Settlement Network</Text>
          <VeilBadge
            label={paymentGateway.mode === "anoma_live" ? "Connected" : "Preview Only"}
            tone={paymentGateway.mode === "anoma_live" ? "shielded" : "warning"}
          />
        </View>
        <View style={styles.statusRow}>
          <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>Account Sync</Text>
          <VeilBadge
            label={dataStore.mode === "supabase_rls" ? "Cloud Synced" : "Device Session"}
            tone={dataStore.mode === "supabase_rls" ? "shielded" : "neutral"}
          />
        </View>
      </VeilCard>

      <View style={styles.btnStack}>
        <VeilButton label="Lock Private Vault" variant="secondary" onPress={handleLockWallet} />
        <VeilButton
          label="Sign Out"
          variant="ghost"
          onPress={() => {
            void handleSignOut();
          }}
        />
      </View>

      <VeilModal
        visible={recoveryOpen}
        title="Recovery Backup"
        onClose={() => {
          setRecoveryOpen(false);
          setBackupJson(null);
        }}
      >
        <Text style={[styles.caption, { color: theme.warning }]}>
          Store this offline in a safe place. Never share it in messages or cloud notes.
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
            Unlock your private vault first to view your recovery backup.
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
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
