import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const positiveDecimalAmountSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d*)(?:\.\d{1,18})?$/, "Invalid token decimal amount")
  .refine((v) => Number(v) > 0, "Amount must be greater than zero");

export const tokenSymbolSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{2,12}$/, "Invalid token symbol");

export const supportedNetworkSchema = z.enum(["bsc", "bsc-testnet"]);

export const groupStatusSchema = z.enum(["active", "paused", "settled", "archived"]);
export const groupMemberRoleSchema = z.enum(["admin", "member"]);
export const contributionRequestStatusSchema = z.enum(["open", "fulfilled", "cancelled", "expired"]);
export const verificationStatusSchema = z.enum(["pending", "self_attested", "verified", "rejected"]);
export const settlementStatusSchema = z.enum([
  "draft",
  "ready",
  "submitted",
  "confirmed",
  "failed",
]);

export const profileSchema = z.object({
  id: uuidSchema,
  username: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-z0-9_]+$/, "Username must be lowercase alphanumeric or underscore"),
  displayName: z.string().trim().min(1).max(80),
  avatarUrl: z.string().url().nullable(),
});

export const groupSchema = z.object({
  id: uuidSchema,
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).nullable(),
  creatorId: uuidSchema,
  contributionTarget: positiveDecimalAmountSchema,
  token: tokenSymbolSchema,
  network: supportedNetworkSchema,
  status: groupStatusSchema,
  createdAt: z.string().datetime(),
});

export const groupMemberSchema = z.object({
  groupId: uuidSchema,
  userId: uuidSchema,
  role: groupMemberRoleSchema,
  joinedAt: z.string().datetime(),
});

export const invitationSchema = z.object({
  id: uuidSchema,
  groupId: uuidSchema,
  tokenHash: z.string().regex(/^[a-f0-9]{64}$/),
  expiresAt: z.string().datetime(),
  revokedAt: z.string().datetime().nullable(),
});

export const contributionRequestSchema = z.object({
  id: uuidSchema,
  groupId: uuidSchema,
  amount: positiveDecimalAmountSchema,
  token: tokenSymbolSchema,
  dueAt: z.string().datetime().nullable(),
  status: contributionRequestStatusSchema,
});

/**
 * Note on privacy: `contribution_attestations` deliberately omits individual
 * contribution amounts from shared group reads and never stores private keys
 * or raw Anoma resource ciphertexts.
 */
export const contributionAttestationSchema = z.object({
  id: uuidSchema,
  groupId: uuidSchema,
  userId: uuidSchema,
  verificationStatus: verificationStatusSchema,
  confirmedAt: z.string().datetime().nullable(),
  evidenceReference: z.string().max(256).nullable(),
});

export const settlementSchema = z.object({
  id: uuidSchema,
  groupId: uuidSchema,
  createdBy: uuidSchema,
  status: settlementStatusSchema,
  createdAt: z.string().datetime(),
});

export const settlementRecipientSchema = z.object({
  id: uuidSchema,
  settlementId: uuidSchema,
  recipientReference: z.string().trim().min(8).max(256),
  amount: positiveDecimalAmountSchema,
});

export type SupportedNetwork = z.infer<typeof supportedNetworkSchema>;
export type GroupStatus = z.infer<typeof groupStatusSchema>;
export type GroupMemberRole = z.infer<typeof groupMemberRoleSchema>;
export type ContributionRequestStatus = z.infer<typeof contributionRequestStatusSchema>;
export type VerificationStatus = z.infer<typeof verificationStatusSchema>;
export type SettlementStatus = z.infer<typeof settlementStatusSchema>;

export type Profile = z.infer<typeof profileSchema>;
export type Group = z.infer<typeof groupSchema>;
export type GroupMember = z.infer<typeof groupMemberSchema>;
export type Invitation = z.infer<typeof invitationSchema>;
export type ContributionRequest = z.infer<typeof contributionRequestSchema>;
export type ContributionAttestation = z.infer<typeof contributionAttestationSchema>;
export type Settlement = z.infer<typeof settlementSchema>;
export type SettlementRecipient = z.infer<typeof settlementRecipientSchema>;
