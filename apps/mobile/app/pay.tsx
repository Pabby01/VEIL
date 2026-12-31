import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { validatePayAddress } from "@veil/anoma";
import {
  executePreparedPayment,
  formatPaymentError,
  preparePaymentWithFee,
  type PreparedPaymentSummary,
  type PaymentSubmissionResult,
} from "@veil/payments";
import { veilRadii, veilSpacing, veilTypography } from "@veil/ui";
import * as LocalAuthentication from "expo-local-authentication";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ErrorState } from "../components/ErrorState";
import { ScreenContainer } from "../components/ScreenContainer";
import { VeilBadge } from "../components/VeilBadge";
import { VeilButton } from "../components/VeilButton";
import { VeilCard } from "../components/VeilCard";
import { VeilHeader } from "../components/VeilHeader";
import { CurrencyIcon } from "../components/VeilIcons";
import { VeilInput } from "../components/VeilInput";
import { useThemePreferencesStore, useVeilTheme } from "../providers/themeStore";
import { useVeilServices } from "../providers/veilServices";
import { isBiometricAuthAvailable } from "../services/secureKeyringStorage";

export default function PayScreen() {
  const params = useLocalSearchParams<{
    groupId?: string;
    requestId?: string;
    amount?: string;
    mode?: string;
  }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useVeilTheme();
  const biometricLockEnabled = useThemePreferencesStore((s) => s.biometricLockEnabled);
  const { dataStore, paymentGateway } = useVeilServices();

  const [recipientAddress, setRecipientAddress] = useState("");
  const [totalAmount, setTotalAmount] = useState(params.amount ?? "");
  const [splitPeople, setSplitPeople] = useState(params.mode === "split" ? "2" : "1");
  const [tokenSymbol, setTokenSymbol] = useState("USDT");
  const [memo, setMemo] = useState("");
  const [prepared, setPrepared] = useState<PreparedPaymentSummary | null>(null);
  const [receipt, setReceipt] = useState<PaymentSubmissionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["session"],
    queryFn: () => dataStore.auth.getSession(),
  });
  const userId = sessionQuery.data?.userId;

  const perPersonAmount = useMemo(() => {
    const total = Number(totalAmount);
    const count = Math.max(1, Number(splitPeople) || 1);
    if (!Number.isFinite(total) || total <= 0) return "0.00";
    return (total / count).toFixed(2);
  }, [splitPeople, totalAmount]);

  const prepareMutation = useMutation({
    mutationFn: async () => {
      const trimmed = recipientAddress.trim();
      if (!trimmed) {
        throw new Error("Enter the recipient's VEIL ID.");
      }
      const validFormat = validatePayAddress(trimmed);
      if (!validFormat) {
        throw new Error("The recipient VEIL ID is invalid. Please double-check and try again.");
      }
      if (!Number(perPersonAmount) || Number(perPersonAmount) <= 0) {
        throw new Error("Enter an amount greater than 0.");
      }
      const idempotencyKey = `veil-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      return preparePaymentWithFee(paymentGateway, {
        network: "bsc-testnet",
        tokenSymbol: tokenSymbol.trim().toUpperCase() || "USDT",
        recipients: [
          {
            payAddress: trimmed,
            amountDecimal: perPersonAmount,
            label: params.groupId ? "Group Split" : "Recipient",
          },
        ],
        groupId:
          params.groupId && /^[0-9a-f-]{36}$/i.test(params.groupId) ? params.groupId : undefined,
        requestId:
          params.requestId && /^[0-9a-f-]{36}$/i.test(params.requestId)
            ? params.requestId
            : undefined,
        note: memo.trim() || undefined,
        idempotencyKey,
      });
    },
    onSuccess: (summary) => {
      setPrepared(summary);
      setReceipt(null);
      setError(null);
    },
    onError: (err) => {
      setError(formatPaymentError(err).message);
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!prepared) throw new Error("Review payment details before sending.");

      if (biometricLockEnabled) {
        const bioAvailable = await isBiometricAuthAvailable();
        if (bioAvailable) {
          const auth = await LocalAuthentication.authenticateAsync({
            promptMessage: "Confirm VEIL payment",
            cancelLabel: "Cancel",
          });
          if (!auth.success) {
            throw new Error("Authentication was cancelled.");
          }
        }
      }

      const result = await executePreparedPayment(paymentGateway, prepared.preparation);

      if (userId) {
        await dataStore.transactions.recordReference({
          userId,
          groupId:
            params.groupId && /^[0-9a-f-]{36}$/i.test(params.groupId) ? params.groupId : null,
          requestId: result.requestId,
          network: prepared.preparation.network,
          tokenSymbol: prepared.preparation.tokenSymbol,
          direction: "sent",
          title: memo.trim() || "Private Payment",
          status: result.status,
          isAuthoritative: result.isAuthoritativeOnChain,
          onChainTxHash: null,
        });

        if (params.groupId) {
          await dataStore.attestations.submitSelfAttestation({
            groupId: params.groupId,
            requestId: params.requestId ?? null,
            userId,
            evidenceReference: result.requestId,
          });
        }
      }

      return result;
    },
    onSuccess: async (result) => {
      setReceipt(result);
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["payment-history"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-dashboard"] });
      if (params.groupId) {
        await queryClient.invalidateQueries({ queryKey: ["group-detail", params.groupId] });
      }
    },
    onError: (err) => {
      setError(formatPaymentError(err).message);
    },
  });

  return (
    <ScreenContainer>
      <VeilHeader title="Send Payment" subtitle="Private peer-to-peer transfer" showBack />

      {error ? <ErrorState title="Payment notice" message={error} /> : null}

      {receipt ? (
        <VeilCard variant="hero">
          <VeilBadge
            label={
              receipt.isAuthoritativeOnChain ? "Settled" : "Preview · Not Settled On-Chain"
            }
            tone={receipt.isAuthoritativeOnChain ? "shielded" : "warning"}
            dot
          />
          <Text style={[styles.receiptTitle, { color: theme.onHeroCard }]}>
            {receipt.isAuthoritativeOnChain
              ? "Payment Sent Privately"
              : "Preview Transfer Saved"}
          </Text>
          <Text style={[styles.caption, { color: theme.outline }]}>
            {receipt.isAuthoritativeOnChain
              ? "Your private transfer is confirmed."
              : "This workspace is in preview mode without a live settlement network connection."}
          </Text>
          <Text style={[styles.monoLine, { color: theme.onHeroCard }]} selectable>
            Ref: {receipt.requestId}
          </Text>
          <View style={styles.rowGap}>
            <VeilButton
              label="View Activity"
              variant="heroInverse"
              onPress={() => router.replace("/(tabs)/activity")}
            />
            <VeilButton
              label="Back to Home"
              variant="secondary"
              onPress={() => router.replace("/(tabs)")}
            />
          </View>
        </VeilCard>
      ) : (
        <>
          <VeilCard variant="elevated">
            <VeilInput
              label="Recipient VEIL ID"
              placeholder="Paste recipient VEIL ID"
              autoCapitalize="none"
              value={recipientAddress}
              onChangeText={setRecipientAddress}
            />

            <View style={styles.twoCol}>
              <View style={styles.flexOne}>
                <VeilInput
                  label="Total amount"
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  value={totalAmount}
                  onChangeText={setTotalAmount}
                />
              </View>
              <View style={styles.flexOne}>
                <VeilInput
                  label="Split people"
                  keyboardType="number-pad"
                  value={splitPeople}
                  onChangeText={setSplitPeople}
                />
              </View>
            </View>

            <View style={styles.tokenRow}>
              {(["USDT", "USDC", "BNB"] as const).map((sym) => {
                const picked = tokenSymbol === sym;
                return (
                  <Pressable
                    key={sym}
                    onPress={() => setTokenSymbol(sym)}
                    accessibilityRole="button"
                    accessibilityLabel={`Pay with ${sym}`}
                    style={[
                      styles.tokenPill,
                      {
                        backgroundColor: picked ? theme.primaryContainer : theme.surface,
                        borderColor: picked ? theme.primary : theme.outlineVariant,
                      },
                    ]}
                  >
                    <CurrencyIcon
                      symbol={sym}
                      color={picked ? theme.onPrimary : theme.onSurfaceVariant}
                      backgroundColor={picked ? theme.primary : theme.surfaceContainerHigh}
                      size={22}
                    />
                    <Text
                      style={[
                        styles.caption,
                        { color: picked ? theme.onSurface : theme.onSurfaceVariant, fontWeight: "700" },
                      ]}
                    >
                      {sym}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <VeilInput
              label="Note (optional)"
              placeholder="Dinner, flights, shared split..."
              value={memo}
              onChangeText={setMemo}
            />

            <View
              style={[
                styles.summaryBar,
                { backgroundColor: theme.surface, borderColor: theme.outlineVariant },
              ]}
            >
              <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>
                Your payment
              </Text>
              <Text style={[styles.amountMono, { color: theme.onSurface }]}>
                {perPersonAmount} {tokenSymbol}
              </Text>
            </View>

            <VeilButton
              label="Review Payment"
              variant="secondary"
              loading={prepareMutation.isPending}
              onPress={() => prepareMutation.mutate()}
            />
          </VeilCard>

          {prepared ? (
            <VeilCard variant="outlined">
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionHead, { color: theme.onSurface }]}>
                  Review Summary
                </Text>
                <VeilBadge
                  label={prepared.fee.isAuthoritative ? "Live Fee" : "Preview"}
                  tone={prepared.fee.isAuthoritative ? "shielded" : "warning"}
                />
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>Amount</Text>
                <Text style={[styles.amountMono, { color: theme.onSurface }]}>
                  {prepared.preparation.totalAmountDecimal} {prepared.preparation.tokenSymbol}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.caption, { color: theme.onSurfaceVariant }]}>Network fee</Text>
                <Text style={[styles.amountMono, { color: theme.onSurface }]}>
                  {prepared.fee.totalEstimatedFee} {prepared.fee.tokenSymbol}
                </Text>
              </View>
              <VeilButton
                label={
                  prepared.preparation.mode === "local_dev_simulation"
                    ? "Save Preview Payment"
                    : "Confirm & Send"
                }
                loading={submitMutation.isPending}
                onPress={() => submitMutation.mutate()}
              />
            </VeilCard>
          ) : null}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  twoCol: {
    flexDirection: "row",
    gap: veilSpacing.sm,
  },
  flexOne: {
    flex: 1,
  },
  tokenRow: {
    flexDirection: "row",
    gap: veilSpacing.sm,
  },
  tokenPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: veilSpacing.xs,
    paddingHorizontal: veilSpacing.md,
    paddingVertical: veilSpacing.xs + 2,
    borderRadius: veilRadii.pill,
    borderWidth: 1,
  },
  summaryBar: {
    borderWidth: 1,
    borderRadius: veilRadii.md,
    paddingHorizontal: veilSpacing.md,
    paddingVertical: veilSpacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  amountMono: {
    ...veilTypography.monoSm,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: veilSpacing.sm,
  },
  sectionHead: {
    ...veilTypography.titleLg,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: veilSpacing.sm,
  },
  caption: {
    ...veilTypography.caption,
  },
  monoLine: {
    ...veilTypography.monoSm,
    maxWidth: "60%",
  },
  receiptTitle: {
    ...veilTypography.titleLg,
  },
  rowGap: {
    gap: veilSpacing.sm,
    marginTop: veilSpacing.sm,
  },
});
