import { useQueryClient } from "@tanstack/react-query";
import { veilBrand, veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ErrorState } from "../components/ErrorState";
import { ScreenContainer } from "../components/ScreenContainer";
import { VeilBadge } from "../components/VeilBadge";
import { VeilButton } from "../components/VeilButton";
import { VeilCard } from "../components/VeilCard";
import { VeilInput } from "../components/VeilInput";
import { useThemePreferencesStore, useVeilTheme } from "../providers/themeStore";
import { useVeilServices } from "../providers/veilServices";
import { useWalletStore } from "../providers/walletStore";

export default function AuthScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { inviteToken } = useLocalSearchParams<{ inviteToken?: string }>();
  const theme = useVeilTheme();
  const themeMode = useThemePreferencesStore((s) => s.themeMode);
  const toggleThemeMode = useThemePreferencesStore((s) => s.toggleThemeMode);
  const { dataStore } = useVeilServices();
  const unlocked = useWalletStore((s) => s.unlocked);

  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const cleanName = displayName.trim() || trimmedEmail.split("@")[0] || "Member";
      const username = (trimmedEmail.split("@")[0] ?? "member")
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "_")
        .slice(0, 24)
        .padEnd(3, "0");

      if (mode === "signin") {
        await dataStore.auth.signInWithEmail(trimmedEmail, password);
      } else {
        await dataStore.auth.signUpWithEmail({
          email: trimmedEmail,
          password,
          displayName: cleanName,
          username,
        });
      }

      if (inviteToken) {
        await dataStore.invitations.redeemInvitation(inviteToken);
      }

      await queryClient.invalidateQueries({ queryKey: ["session"] });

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
      setError(err instanceof Error ? err.message : "Could not sign in right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.topBar}>
        <View style={styles.brandMark}>
          <View style={[styles.logoBox, { backgroundColor: theme.primary }]}>
            <Text style={[styles.logoGlyph, { color: theme.onPrimary }]}>V</Text>
          </View>
          <Text style={[styles.brandName, { color: theme.onSurface }]}>{veilBrand.name}</Text>
        </View>

        <Pressable
          onPress={toggleThemeMode}
          style={[
            styles.themeToggle,
            { backgroundColor: theme.surfaceContainerLow, borderColor: theme.outlineVariant },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Toggle color theme"
        >
          <Text style={[styles.themeText, { color: theme.onSurfaceVariant }]}>
            {themeMode === "dark" ? "Light" : "Dark"}
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.visualCard,
          { backgroundColor: theme.surfaceContainerLow, borderColor: theme.outlineVariant },
        ]}
      >
        <View style={[styles.shieldRingOuter, { borderColor: theme.primaryContainer }]}>
          <View
            style={[
              styles.shieldRingInner,
              { backgroundColor: theme.primaryContainer, borderColor: theme.primary },
            ]}
          >
            <Text style={[styles.shieldMark, { color: theme.primary }]}>◆</Text>
          </View>
        </View>
        <VeilBadge label="Protected by Anoma Privacy" tone="shielded" dot />
      </View>

      <View style={styles.heroCopy}>
        <Text style={[styles.headline, { color: theme.onSurface }]}>{veilBrand.tagline}</Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          Split bills, pool trip funds, and send private payments to friends in seconds.
        </Text>
      </View>

      {inviteToken ? (
        <VeilCard
          variant="outlined"
          style={{
            backgroundColor: theme.secondaryContainer,
            borderColor: theme.secondary,
          }}
        >
          <Text style={[styles.inviteTitle, { color: theme.onSecondaryContainer }]}>
            Group invitation attached
          </Text>
          <Text style={[styles.inviteCopy, { color: theme.onSurface }]}>
            Continue below to accept your invitation and join the group.
          </Text>
        </VeilCard>
      ) : null}

      {error ? <ErrorState title="Check your details" message={error} /> : null}

      <VeilCard variant="elevated">
        <View
          style={[
            styles.modeSwitch,
            { backgroundColor: theme.surface, borderColor: theme.outlineVariant },
          ]}
        >
          {(
            [
              { key: "signup", label: "Create Account" },
              { key: "signin", label: "Sign In" },
            ] as const
          ).map((item) => {
            const active = mode === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  setMode(item.key);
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
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.form}>
          {mode === "signup" ? (
            <VeilInput
              label="Your name"
              placeholder="e.g. Jordan"
              value={displayName}
              onChangeText={setDisplayName}
            />
          ) : null}

          <VeilInput
            label="Email"
            placeholder="name@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <VeilInput
            label="Password"
            placeholder="At least 6 characters"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <VeilButton
            label={mode === "signup" ? "Create Your Account" : "Sign In"}
            loading={loading}
            onPress={() => {
              void handleSubmit();
            }}
          />
        </View>
      </VeilCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandMark: {
    flexDirection: "row",
    alignItems: "center",
    gap: veilSpacing.sm,
  },
  logoBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  logoGlyph: {
    fontSize: 16,
    fontWeight: "800",
  },
  brandName: {
    ...veilTypography.titleLg,
    letterSpacing: 1.5,
  },
  themeToggle: {
    paddingHorizontal: veilSpacing.md,
    paddingVertical: veilSpacing.xs,
    borderRadius: veilRadii.pill,
    borderWidth: 1,
  },
  themeText: {
    ...veilTypography.caption,
    fontWeight: "600",
  },
  visualCard: {
    borderWidth: 1,
    borderRadius: veilRadii.xl,
    paddingVertical: veilSpacing.xl,
    paddingHorizontal: veilSpacing.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: veilSpacing.md,
  },
  shieldRingOuter: {
    width: 84,
    height: 84,
    borderRadius: veilRadii.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  shieldRingInner: {
    width: 58,
    height: 58,
    borderRadius: veilRadii.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  shieldMark: {
    fontSize: 24,
    fontWeight: "700",
  },
  heroCopy: {
    gap: veilSpacing.xs,
  },
  headline: {
    ...veilTypography.headlineLgMobile,
  },
  subtitle: {
    ...veilTypography.bodyLg,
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
