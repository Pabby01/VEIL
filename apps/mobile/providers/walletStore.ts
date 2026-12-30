import { create } from "zustand";

interface WalletSessionState {
  sdkReady: boolean;
  unlocked: boolean;
  payAddress: string | null;
  hideBalances: boolean;
  setSdkReady: (ready: boolean) => void;
  setUnlocked: (unlocked: boolean, payAddress?: string | null) => void;
  toggleHideBalances: () => void;
  lockSession: () => void;
}

/**
 * Ephemeral in-memory wallet session state.
 * Raw key material is NEVER persisted in Zustand or AsyncStorage.
 */
export const useWalletStore = create<WalletSessionState>((set) => ({
  sdkReady: false,
  unlocked: false,
  payAddress: null,
  hideBalances: true,
  setSdkReady: (sdkReady) => set({ sdkReady }),
  setUnlocked: (unlocked, payAddress = null) => set({ unlocked, payAddress }),
  toggleHideBalances: () => set((s) => ({ hideBalances: !s.hideBalances })),
  lockSession: () => set({ unlocked: false, payAddress: null }),
}));
