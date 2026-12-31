"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LocalDevPaymentGateway, type PaymentGateway } from "@veil/payments";
import { createVeilDataStore, type VeilDataStore } from "@veil/shared";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type WebThemeMode = "dark" | "light";

interface WebAppContextValue {
  dataStore: VeilDataStore;
  paymentGateway: PaymentGateway;
  themeMode: WebThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: WebThemeMode) => void;
  hideBalances: boolean;
  toggleHideBalances: () => void;
}

const WebAppContext = createContext<WebAppContextValue | null>(null);

export function WebAppProvider({ children }: { children: ReactNode }) {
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

  const [themeMode, setThemeModeState] = useState<WebThemeMode>("dark");
  const [hideBalances, setHideBalances] = useState<boolean>(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("veil-color-scheme");
      if (stored === "light" || stored === "dark") {
        setThemeModeState(stored);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const applyThemeMeta = useCallback((next: WebThemeMode) => {
    setThemeModeState(next);
    if (typeof document !== "undefined") {
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) meta.setAttribute("content", next);
    }
    try {
      localStorage.setItem("veil-color-scheme", next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    applyThemeMeta(themeMode === "dark" ? "light" : "dark");
  }, [applyThemeMeta, themeMode]);

  const toggleHideBalances = useCallback(() => {
    setHideBalances((prev) => !prev);
  }, []);

  const services = useMemo(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const dataStore = createVeilDataStore({ supabaseUrl, supabaseAnonKey });
    // Web never generates or holds shielded ARM keyrings; local dev preview gateway is used safely
    const paymentGateway: PaymentGateway = new LocalDevPaymentGateway();
    return { dataStore, paymentGateway };
  }, []);

  const value = useMemo<WebAppContextValue>(
    () => ({
      ...services,
      themeMode,
      toggleTheme,
      setThemeMode: applyThemeMeta,
      hideBalances,
      toggleHideBalances,
    }),
    [applyThemeMeta, hideBalances, services, themeMode, toggleHideBalances, toggleTheme],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <WebAppContext.Provider value={value}>{children}</WebAppContext.Provider>
    </QueryClientProvider>
  );
}

export function useWebApp(): WebAppContextValue {
  const ctx = useContext(WebAppContext);
  if (!ctx) {
    throw new Error("useWebApp must be used inside WebAppProvider");
  }
  return ctx;
}
