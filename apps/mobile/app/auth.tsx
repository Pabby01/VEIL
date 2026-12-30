import { veilBrand, veilColors, veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ErrorState } from "../components/ErrorState";
import { ScreenContainer } from "../components/ScreenContainer";
import { VeilButton } from "../components/VeilButton";
import { VeilInput } from "../components/VeilInput";

export default function AuthScreen() {
  const router = useRouter();
  const { inviteToken } = useLocalSearchParams<{ inviteToken?: string }>();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleContinue = () => {
    const trimmed = email.trim();
    if (!trimmed.includes("@")) {
      setError("Enter a valid email address to continue with Supabase Auth.");
      return;
    }
    setError(null);
    router.push("/onboarding");
  };

  return (
    <ScreenContainer>
      <View style={styles.hero}>
        <Text style={styles.brand}>{veilBrand.name}</Text>
        <Text style={styles.title}>Private social payments, backed by Anoma</Text>
        <Text style={styles.subtitle}>
          Sign in to sync group invitations. Your cryptographic keyring stays strictly on this
          device.
        </Text>
      </View>

      {inviteToken ? (
        <View style={styles.inviteBanner}>
          <Text style={styles.inviteTitle}>Group invitation detected</Text>
          <Text style={styles.inviteCopy}>
            Complete sign-in to redeem your WhatsApp invitation securely.
          </Text>
        </View>
      ) : null}

      {error ? <ErrorState message={error} /> : null}

      <View style={styles.form}>
        <VeilInput
          label="Email address"
          placeholder="you@domain.com"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          hint="Used for Supabase social group authentication only — never linked to private keys."
        />
        <VeilButton label="Continue" onPress={handleContinue} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: veilSpacing.xs,
    marginTop: veilSpacing.md,
  },
  brand: {
    ...veilTypography.micro,
    color: veilColors.accent,
    letterSpacing: 1.8,
  },
  title: {
    ...veilTypography.title,
    color: veilColors.textPrimary,
  },
  subtitle: {
    ...veilTypography.body,
    color: veilColors.textSecondary,
  },
  inviteBanner: {
    backgroundColor: veilColors.accentMuted,
    borderRadius: veilRadii.md,
    padding: veilSpacing.md,
    gap: veilSpacing.xxs,
  },
  inviteTitle: {
    ...veilTypography.headline,
    color: veilColors.accent,
  },
  inviteCopy: {
    ...veilTypography.caption,
    color: veilColors.textPrimary,
  },
  form: {
    gap: veilSpacing.md,
    marginTop: veilSpacing.sm,
  },
});
