import {
  buildInvitationUrl,
  buildWhatsAppInviteShareUrl,
  hashInvitationToken,
  type Group,
  type GroupMember,
  ValidationError,
} from "@veil/shared";
import { z } from "zod";

export const createGroupInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).nullable().default(null),
  contributionTarget: z.string().regex(/^(?:0|[1-9]\d*)(?:\.\d{1,18})?$/),
  token: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,12}$/),
  network: z.enum(["bsc", "bsc-testnet"]),
});

export type CreateGroupInput = z.infer<typeof createGroupInputSchema>;

export interface GroupRepository {
  createGroup(creatorId: string, input: CreateGroupInput): Promise<Group>;
  listMemberGroups(userId: string): Promise<Group[]>;
  getMembership(groupId: string, userId: string): Promise<GroupMember | null>;
}

/** Validates group creation input and enforces zero wallet-secret storage on backend. */
export async function createPrivateGroup(
  repo: GroupRepository,
  creatorId: string,
  rawInput: unknown
): Promise<Group> {
  const parsed = createGroupInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError("Invalid group creation parameters", {
      issues: parsed.error.issues,
    });
  }
  return repo.createGroup(creatorId, parsed.data);
}

/**
 * Generates an invite payload for WhatsApp sharing. Only `tokenHash` is stored
 * server-side; the raw token travels solely to the inviter for sharing.
 */
export function prepareGroupInviteShare(input: {
  groupName: string;
  rawToken: string;
  webBaseUrl: string;
  inviterDisplayName?: string;
}): { tokenHash: string; inviteUrl: string; whatsappShareUrl: string } {
  const tokenHash = hashInvitationToken(input.rawToken);
  const inviteUrl = buildInvitationUrl({
    webBaseUrl: input.webBaseUrl,
    token: input.rawToken,
  });
  const whatsappShareUrl = buildWhatsAppInviteShareUrl({
    groupName: input.groupName,
    inviteUrl,
    inviterDisplayName: input.inviterDisplayName,
  });
  return { tokenHash, inviteUrl, whatsappShareUrl };
}
