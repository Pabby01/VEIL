import { veilBrand, veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ErrorState } from "../components/ErrorState";
import { HonestyBanner } from "../components/HonestyBanner";
import { ScreenContainer } from "../components/ScreenContainer";
import { VeilBadge } from "../components/VeilBadge";
import { VeilButton } from "../components/VeilButton";
import { VeilCard } from "../components/VeilCard";
import { VeilInput } from "../components/VeilInput";
import { useVeilTheme } from "../providers/themeStore";
import { useVeilServices } from "../providers/veilServices";
import { useWalletStore } from "../providers/walletStore";

export default function AuthScreen() {
  const router = useRouter();
  const { inviteToken } = useLocalSearchParams<{ inviteToken?: string }>();
  const theme = useVeilTheme();
  const { dataStore } = useVeilServices();
  const unlocked = useWalletStore((s) => s.unlocked);

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const session =
        mode === "signin"
          ? await dataStore.auth.signInWithEmail(trimmedEmail, password)
          : await dataStore.auth.signUpWithEmail({
              email: trimmedEmail,
              password,
              displayName: displayName.trim() || trimmedEmail.split("@")[0] || "VEIL Member",
              username:
                username.trim() ||
                (trimmedEmail.split("@")[0] ?? "member")
                  .toLowerCase()
                  .replace(/[^a-z0-9_]/g, "_"),
            });

      if (inviteToken) {
        const redeemed = await dataStore.invitations.redeemInvitation(inviteToken);
        setNotice(`Joined group (${redeemed.groupId}) securely as ${session.email}.`);
      }

      if (unlocked) {
        router.replace("/(tabs)");
      } else {
        router.replace(
          inviteToken
            ? `/onboarding?inviteToken=${encodeURIComponent(inviteToken)}`
            : "/onboarding",
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.hero}>
        <View style={styles.brandRow}>
          <Text style={[styles.brand, { color: theme.primary }]}>{veilBrand.name}</Text>
          <VeilBadge label="Zero-Leak Social Pay" tone="shielded" dot />
        </View>
        <Text style={[styles.title, { color: theme.onSurface }]}>{veilBrand.tagline}</Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          Coordinate private group splits via WhatsApp while keeping your Anoma shielded keyring
          exclusively on your device.
        </Text>
      </View>

      <HonestyBanner />

      {inviteToken ? (
        <VeilCard
          variant="outlined"
          style={{
            backgroundColor: theme.secondaryContainer,
            borderColor: theme.secondary,
          }}
        >
          <Text style={[styles.inviteTitle, { color: theme.onSecondaryContainer }]}>
            WhatsApp Group Invitation Ready
          </Text>
          <Text style={[styles.inviteCopy, { color: theme.onSurface }]}>
            Sign in or create an account to redeem your invite token securely.
          </Text>
        </VeilCard>
      ) : null}

      {notice ? (
        <VeilCard variant="outlined">
          <Text style={[styles.inviteCopy, { color: theme.secondary }]}>{notice}</Text>
        </VeilCard>
      ) : null}

      {error ? <ErrorState title="Unable to authenticate" message={error} /> : null}

      <VeilCard variant="elevated">
        <View
          style={[
            styles.modeSwitch,
            { backgroundColor: theme.surface, borderColor: theme.outlineVariant },
          ]}
        >
          {(["signin", "signup"] as const).map((item) => {
            const active = mode === item;
            return (
              <Pressable
                key={item}
                onPress={() => {
                  setMode(item);
                  setError(null);
                }}
                style={[styles.modePill, active && { backgroundColor: theme.surfaceContainer }]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: active ? theme.onSurface : theme.outline },
                  ]}
                >
                  {item === "signin" ? "Sign In" : "Create Account"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.form}>
          {mode === "signup" ? (
            <>
              <VeilInput
                label="Display name"
                placeholder="e.g. Amara O."
                value={displayName}
                onChangeText={setDisplayName}
              />
              <VeilInput
                label="Handle"
                placeholder="amara_v"
                autoCapitalize="none"
                value={username}
                onChangeText={setUsername}
                prefix="@"
              />
            </>
          ) : null}

          <VeilInput
            label="Email address"
            placeholder="you@domain.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            hint="Used for Supabase social group access only — never linked to private keys."
          />

          <VeilInput
            label="Password"
            placeholder="Minimum 6 characters"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <VeilButton
            label={mode === "signin" ? "Sign in & continue" : "Create VEIL account"}
            loading={loading}
            onPress={() => {
              void handleSubmit();
            }}
          />

          {dataStore.mode === "local_dev_in_memory" ? (
            <VeilButton
              label="Continue with Local Preview Session"
              variant="ghost"
              size="sm"
              onPress={() => router.replace("/onboarding")}
            />
          ) : null}
        </View>
      </VeilCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: veilSpacing.xs,
    marginTop: veilSpacing.sm,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    ...veilTypography.titleLg,
    letterSpacing: 2,
  },
  title: {
    ...veilTypography.title,
  },
  subtitle: {
    ...veilTypography.body,
  },
  inviteTitle: {
    ...veilTypography.headline,
  },
  inviteCopy: {
    ...veilTypography.caption,
  },
  modeSwitch: {
    flexDirection: "row",
    borderRadius: veilRadii.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  modePill: {
    flex: 1,
    paddingVertical: veilSpacing.sm,
    borderRadius: veilRadii.pill,
    alignItems: "center",
  },
  modeText: {
    ...veilTypography.caption,
    fontWeight: "600",
  },
  form: {
    gap: veilSpacing.md,
  },
});
