import { z } from "zod";
import { ValidationError } from "../errors/VeilError";

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https?:\/\/.+/.test(v), {
    message: "Must be empty or a valid http(s) URL",
  });

const optionalEvmAddress = z
  .string()
  .trim()
  .refine((v) => v === "" || /^0x[0-9a-fA-F]{40}$/.test(v), {
    message: "Must be empty or a valid 20-byte 0x EVM address",
  });

export const serverEnvSchema = z.object({
  VEIL_APP_ENV: z.enum(["development", "staging", "production"]).default("development"),
  VEIL_APP_SCHEME: z.string().min(2).default("veil"),
  VEIL_WEB_BASE_URL: z.string().url(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  ANOMA_TRANSFER_BACKEND_URL: optionalUrl.default(""),
  ANOMA_INDEXER_URL: optionalUrl.default(""),
  BSC_CHAIN_ID: z.coerce.number().int().refine((n) => n === 56 || n === 97, {
    message: "BSC_CHAIN_ID must be 56 (mainnet) or 97 (testnet)",
  }),
  BSC_RPC_URL: optionalUrl.default(""),
  BSC_PROTOCOL_ADAPTER_ADDRESS: optionalEvmAddress.default(""),
  BSC_FORWARDER_ADDRESS: optionalEvmAddress.default(""),
  BSC_GENERIC_CALL_FORWARDER_ADDRESS: optionalEvmAddress.default(""),
  WHATSAPP_CLOUD_API_TOKEN: z.string().optional().default(""),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional().default(""),
  WHATSAPP_WEBHOOK_VERIFY_TOKEN: z.string().optional().default(""),
});

export const mobileEnvSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z.string().url(),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  EXPO_PUBLIC_VEIL_WEB_BASE_URL: z.string().url().optional(),
  EXPO_PUBLIC_ANOMA_TRANSFER_BACKEND_URL: optionalUrl.default(""),
  EXPO_PUBLIC_ANOMA_INDEXER_URL: optionalUrl.default(""),
  EXPO_PUBLIC_BSC_CHAIN_ID: z.coerce.number().int().default(97),
});

export const webEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  NEXT_PUBLIC_VEIL_APP_SCHEME: z.string().min(2).default("veil"),
  NEXT_PUBLIC_ANOMA_TRANSFER_BACKEND_URL: optionalUrl.default(""),
  NEXT_PUBLIC_ANOMA_INDEXER_URL: optionalUrl.default(""),
  NEXT_PUBLIC_BSC_CHAIN_ID: z.coerce.number().int().default(97),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type MobileEnv = z.infer<typeof mobileEnvSchema>;
export type WebEnv = z.infer<typeof webEnvSchema>;

function formatIssues(issues: z.ZodIssue[]): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.join(".") || "_root";
    fields[key] = [...(fields[key] ?? []), issue.message];
  }
  return fields;
}

export function parseServerEnv(raw: Record<string, string | undefined>): ServerEnv {
  const parsed = serverEnvSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError("Invalid server environment configuration", {
      fields: formatIssues(parsed.error.issues),
    });
  }
  return parsed.data;
}

export function parseMobileEnv(raw: Record<string, string | undefined>): MobileEnv {
  const parsed = mobileEnvSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError("Invalid mobile environment configuration", {
      fields: formatIssues(parsed.error.issues),
    });
  }
  return parsed.data;
}

export function parseWebEnv(raw: Record<string, string | undefined>): WebEnv {
  const parsed = webEnvSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError("Invalid web environment configuration", {
      fields: formatIssues(parsed.error.issues),
    });
  }
  return parsed.data;
}
