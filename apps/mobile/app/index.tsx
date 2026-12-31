import { useQuery } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { LoadingState } from "../components/LoadingState";
import { useVeilServices } from "../providers/veilServices";
import { useWalletStore } from "../providers/walletStore";

export default function RootIndex() {
  const { dataStore } = useVeilServices();
  const unlocked = useWalletStore((s) => s.unlocked);

  const sessionQuery = useQuery({
    queryKey: ["session"],
    queryFn: () => dataStore.auth.getSession(),
  });

  if (sessionQuery.isLoading) {
    return <LoadingState message="Restoring VEIL session..." />;
  }

  if (!sessionQuery.data) {
    return <Redirect href="/auth" />;
  }

  if (!unlocked) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)" />;
}
