import { LocalDevDataStore } from "./localDevStore";
import { SupabaseRlsDataStore } from "./supabaseClient";
import type { VeilDataStore } from "./types";

export * from "./types";
export * from "./supabaseClient";
export * from "./localDevStore";

export function createVeilDataStore(config?: {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}): VeilDataStore {
  const url = config?.supabaseUrl?.trim();
  const anonKey = config?.supabaseAnonKey?.trim();

  if (url && anonKey && /^https?:\/\/.+/.test(url) && anonKey.length >= 20) {
    return new SupabaseRlsDataStore({ supabaseUrl: url, supabaseAnonKey: anonKey });
  }
  return new LocalDevDataStore();
}
