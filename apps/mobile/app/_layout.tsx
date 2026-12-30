import "../polyfills";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { verifyArmBindingsHealth } from "@veil/anoma";
import { createLogger } from "@veil/shared";
import { veilColors } from "@veil/ui";
import * as Linking from "expo-linking";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ErrorState } from "../components/ErrorState";
import { LoadingState } from "../components/LoadingState";
import { useWalletStore } from "../providers/walletStore";
import { validateIncomingVeilUrl } from "../services/whatsappService";

const logger = createLogger("mobile:root");

export default function RootLayout() {
  const router = useRouter();
  const [queryClient] = useState(() => new QueryClient());
  const { sdkReady, setSdkReady } = useWalletStore();
  const [initError, setInitError] = useState<string | null>(null);

  const bootstrap = async () => {
    setInitError(null);
    try {
      const health = await verifyArmBindingsHealth();
      if (!health.bindingsReady) {
        throw new Error("ARM native bindings health check returned false");
      }
      logger.info("Anoma ARM runtime initialized", {
        bindingsReady: health.bindingsReady,
        sampleRandomByteLength: health.sampleRandomByteLength,
      });
      setSdkReady(true);
    } catch (error) {
      logger.error("Failed to initialize Anoma bindings", { error });
      setInitError(error instanceof Error ? error.message : "Failed to initialize Anoma SDK");
    }
  };

  useEffect(() => {
    void bootstrap();
  }, []);

  useEffect(() => {
    const handleDeepLink = (url: string | null) => {
      if (!url) return;
      try {
        const action = validateIncomingVeilUrl(url);
        if (action.type === "invite") {
          router.push({ pathname: "/auth", params: { inviteToken: action.token } });
        }
      } catch (error) {
        logger.warn("Rejected invalid incoming deep link", { error });
      }
    };

    void Linking.getInitialURL().then(handleDeepLink);
    const subscription = Linking.addEventListener("url", (event) => handleDeepLink(event.url));
    return () => subscription.remove();
  }, [router]);

  if (initError) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <ErrorState
          title="Shielded Engine Unavailable"
          message={initError}
          onRetry={() => void bootstrap()}
        />
      </SafeAreaProvider>
    );
  }

  if (!sdkReady) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <LoadingState message="Loading Anoma shielded cryptographic runtime..." />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: veilColors.background },
            headerTintColor: veilColors.textPrimary,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: veilColors.background },
          }}
        >
          <Stack.Screen name="index" options={{ title: "VEIL" }} />
          <Stack.Screen name="auth" options={{ title: "Sign In" }} />
          <Stack.Screen name="onboarding" options={{ title: "Shielded Wallet" }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
