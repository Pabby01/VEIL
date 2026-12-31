import { restoreKeyring, type UserKeyring } from "@veil/anoma";
import {
  AnomaPaymentGateway,
  LocalDevPaymentGateway,
  type PaymentGateway,
} from "@veil/payments";
import { createVeilDataStore, type VeilDataStore } from "@veil/shared";
import { createContext, useContext, useMemo, useRef, type ReactNode } from "react";
import { expoSecureKeyringStorage } from "../services/secureKeyringStorage";

export interface VeilServicesContextValue {
  dataStore: VeilDataStore;
  paymentGateway: PaymentGateway;
  setSessionKeyring: (keyring: UserKeyring | null) => void;
  getSessionKeyring: () => Promise<UserKeyring | null>;
}

const VeilServicesContext = createContext<VeilServicesContextValue | null>(null);

export function VeilServicesProvider({ children }: { children: ReactNode }) {
  const activeKeyringRef = useRef<UserKeyring | null>(null);

  const value = useMemo<VeilServicesContextValue>(() => {
    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    const backendUrl = process.env.EXPO_PUBLIC_ANOMA_TRANSFER_BACKEND_URL?.trim();
    const indexerUrl = process.env.EXPO_PUBLIC_ANOMA_INDEXER_URL?.trim();

    const dataStore = createVeilDataStore({ supabaseUrl, supabaseAnonKey });

    const getSessionKeyring = async (): Promise<UserKeyring | null> => {
      if (activeKeyringRef.current) return activeKeyringRef.current;
      try {
        const raw = await expoSecureKeyringStorage.readSerializedKeyring();
        if (!raw) return null;
        const restored = restoreKeyring(JSON.parse(raw));
        activeKeyringRef.current = restored;
        return restored;
      } catch {
        return null;
      }
    };

    const paymentGateway: PaymentGateway =
      backendUrl && indexerUrl
        ? new AnomaPaymentGateway({
            backendBaseUrl: backendUrl,
            indexerBaseUrl: indexerUrl,
            getActiveKeyring: getSessionKeyring,
            allowMainnetExecution: false,
          })
        : new LocalDevPaymentGateway();

    return {
      dataStore,
      paymentGateway,
      setSessionKeyring: (keyring) => {
        activeKeyringRef.current = keyring;
      },
      getSessionKeyring,
    };
  }, []);

  return <VeilServicesContext.Provider value={value}>{children}</VeilServicesContext.Provider>;
}

export function useVeilServices(): VeilServicesContextValue {
  const ctx = useContext(VeilServicesContext);
  if (!ctx) {
    throw new Error("useVeilServices must be used inside VeilServicesProvider");
  }
  return ctx;
}
