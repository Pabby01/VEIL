import { veilBrand, veilColors, veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScreenContainer } from "../components/ScreenContainer";
import { VeilButton } from "../components/VeilButton";
import { useWalletStore } from "../providers/walletStore";

export default function HomeDashboardScreen() {
  const router = useRouter();
  const { unlocked, payAddress, hideBalances, toggleHideBalances } = useWalletStore();

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.brandMark}>{veilBrand.name}</Text>
          <Text style={styles.tagline}>{veilBrand.tagline}</Text>
        </View>
        <View style={styles.networkPill}>
          <View style={styles.networkDot} />
          <Text style={styles.networkText}>BSC · Anoma</Text>
        </View>
      </View>

      <View style={styles.balanceCard}>
        <View style={styles.balanceHeader}>
          <Text style={styles.cardEyebrow}>SHIELDED BALANCE</Text>
          <Pressable onPress={toggleHideBalances}>
            <Text style={styles.maskToggle}>{hideBalances ? "Reveal" : "Mask"}</Text>
          </Pressable>
        </View>

        <Text style={styles.balanceAmount}>
          {hideBalances ? "••••••" : "0.00 USDC"}
        </Text>
        <Text style={styles.balanceSubtext}>
          {unlocked && payAddress
            ? `Pay Address: ${payAddress.slice(0, 12)}...${payAddress.slice(-8)}`
            : "Local keyring locked — initialize or unlock to view shielded notes"}
        </Text>

        <View style={styles.actionRow}>
          <VeilButton
            label={unlocked ? "Wallet Ready" : "Set Up Wallet"}
            onPress={() => router.push("/onboarding")}
            style={styles.flexAction}
          />
          <VeilButton
            label="Account"
            variant="secondary"
            onPress={() => router.push("/auth")}
            style={styles.flexAction}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Private Payment Groups</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No active payment groups yet</Text>
          <Text style={styles.emptyBody}>
            Create a shielded group for trips, shared dinners, or team splits and invite friends
            directly through WhatsApp without exposing individual contributions.
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brandMark: {
    ...veilTypography.display,
    color: veilColors.textPrimary,
    letterSpacing: 1.5,
  },
  tagline: {
    ...veilTypography.caption,
    color: veilColors.textSecondary,
    marginTop: 2,
  },
  networkPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: veilSpacing.xs,
    backgroundColor: veilColors.accentMuted,
    paddingHorizontal: veilSpacing.sm,
    paddingVertical: veilSpacing.xs,
    borderRadius: veilRadii.pill,
  },
  networkDot: {
    width: 7,
    height: 7,
    borderRadius: veilRadii.pill,
    backgroundColor: veilColors.accent,
  },
  networkText: {
    ...veilTypography.micro,
    color: veilColors.accent,
  },
  balanceCard: {
    backgroundColor: veilColors.surface,
    borderRadius: veilRadii.xl,
    borderWidth: 1,
    borderColor: veilColors.border,
    padding: veilSpacing.xl,
    gap: veilSpacing.md,
  },
  balanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardEyebrow: {
    ...veilTypography.micro,
    color: veilColors.textMuted,
  },
  maskToggle: {
    ...veilTypography.caption,
    color: veilColors.accent,
  },
  balanceAmount: {
    ...veilTypography.display,
    ...veilTypography.numeric,
    color: veilColors.textPrimary,
  },
  balanceSubtext: {
    ...veilTypography.caption,
    color: veilColors.textSecondary,
  },
  actionRow: {
    flexDirection: "row",
    gap: veilSpacing.sm,
    marginTop: veilSpacing.xs,
  },
  flexAction: {
    flex: 1,
  },
  section: {
    gap: veilSpacing.sm,
  },
  sectionTitle: {
    ...veilTypography.headline,
    color: veilColors.textPrimary,
  },
  emptyCard: {
    backgroundColor: veilColors.surface,
    borderRadius: veilRadii.lg,
    borderWidth: 1,
    borderColor: veilColors.borderSubtle,
    padding: veilSpacing.lg,
    gap: veilSpacing.xs,
  },
  emptyTitle: {
    ...veilTypography.headline,
    color: veilColors.textPrimary,
  },
  emptyBody: {
    ...veilTypography.body,
    color: veilColors.textSecondary,
  },
});
