import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import { StyleSheet, Text, View } from "react-native";
import { useVeilTheme } from "../providers/themeStore";
import { useVeilServices } from "../providers/veilServices";

export function HonestyBanner({ compact = false }: { compact?: boolean }) {
  const theme = useVeilTheme();
  const { dataStore, paymentGateway } = useVeilServices();

  const isLocalData = dataStore.mode === "local_dev_in_memory";
  const isLocalPay = paymentGateway.mode === "local_dev_simulation";

  if (!isLocalData && !isLocalPay) {
    return null;
  }

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.warningContainer,
          borderColor: theme.warning,
        },
      ]}
      accessibilityRole="text"
    >
      <Text style={[styles.title, { color: theme.warning }]}>
        {isLocalPay ? "Local Test Mode — Not an On-Chain Broadcast" : "Local Preview Persistence"}
      </Text>
      {!compact ? (
        <Text style={[styles.copy, { color: theme.onSurfaceVariant }]}>
          {isLocalPay
            ? "Anoma BSC Testnet infrastructure is currently unconfigured/blocked. Payments recorded here are local UI test states (local_simulated), never real blockchain confirmations."
            : "Supabase credentials are not configured; social state is stored locally in memory for this session."}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: veilRadii.md,
    paddingHorizontal: veilSpacing.md,
    paddingVertical: veilSpacing.sm,
    gap: 2,
  },
  title: {
    ...veilTypography.micro,
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  copy: {
    ...veilTypography.caption,
  },
});
