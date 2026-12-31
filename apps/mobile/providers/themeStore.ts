import { veilThemes, type VeilThemeColors, type VeilThemeMode } from "@veil/ui";
import { create } from "zustand";

interface ThemeAndPreferencesState {
  themeMode: VeilThemeMode;
  hideBalancesOnLaunch: boolean;
  biometricLockEnabled: boolean;
  notifyGroupInvites: boolean;
  notifyPaymentReminders: boolean;
  notifySettlementUpdates: boolean;
  toggleThemeMode: () => void;
  setThemeMode: (mode: VeilThemeMode) => void;
  setHideBalancesOnLaunch: (value: boolean) => void;
  setBiometricLockEnabled: (value: boolean) => void;
  setNotificationPreference: (
    key: "notifyGroupInvites" | "notifyPaymentReminders" | "notifySettlementUpdates",
    value: boolean
  ) => void;
}

export const useThemePreferencesStore = create<ThemeAndPreferencesState>((set) => ({
  themeMode: "dark",
  hideBalancesOnLaunch: true,
  biometricLockEnabled: true,
  notifyGroupInvites: true,
  notifyPaymentReminders: true,
  notifySettlementUpdates: true,
  toggleThemeMode: () =>
    set((s) => ({ themeMode: s.themeMode === "dark" ? "light" : "dark" })),
  setThemeMode: (themeMode) => set({ themeMode }),
  setHideBalancesOnLaunch: (hideBalancesOnLaunch) => set({ hideBalancesOnLaunch }),
  setBiometricLockEnabled: (biometricLockEnabled) => set({ biometricLockEnabled }),
  setNotificationPreference: (key, value) => set({ [key]: value }),
}));

export function useVeilTheme(): VeilThemeColors {
  const mode = useThemePreferencesStore((s) => s.themeMode);
  return veilThemes[mode];
}
