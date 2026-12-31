import "../polyfills";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { useThemePreferencesStore, useVeilTheme } from "../providers/themeStore";
import { VeilServicesProvider } from "../providers/veilServices";
import { validateIncomingVeilUrl } from "../services/whatsappService";

function DeepLinkBridge() {
  const router = useRouter();
  const url = Linking.useURL();

  useEffect(() => {
    if (!url) return;
    try {
      const action = validateIncomingVeilUrl(url);
      if (action.type === "invite") {
        router.replace(`/auth?inviteToken=${encodeURIComponent(action.token)}`);
      } else if (action.type === "contribute") {
        router.replace(
          `/pay?groupId=${encodeURIComponent(action.groupId)}${
            action.requestId ? `&requestId=${encodeURIComponent(action.requestId)}` : ""
          }`,
        );
      } else if (action.type === "group") {
        router.replace(`/group/${encodeURIComponent(action.groupId)}`);
      }
    } catch {
      // Ignore unrelated Expo dev URLs that do not match VEIL deep link rules
    }
  }, [router, url]);

  return null;
}

function RootNavigator() {
  const theme = useVeilTheme();
  const mode = useThemePreferencesStore((s) => s.themeMode);

  return (
    <>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <DeepLinkBridge />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.surface },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="group/[id]" />
        <Stack.Screen name="pay" />
        <Stack.Screen name="settings" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 10_000,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <VeilServicesProvider>
        <RootNavigator />
      </VeilServicesProvider>
    </QueryClientProvider>
  );
}
