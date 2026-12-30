import { z } from "zod";

/**
 * Future Phase 2 WhatsApp Cloud API Contracts.
 * Credentials are NOT configured in Phase 1; WhatsApp must never receive
 * wallet secrets, private keys, or transaction signing requests.
 */

export const whatsappNotificationOptInSchema = z.object({
  userId: z.string().uuid(),
  phoneE164Hash: z.string().regex(/^[a-f0-9]{64}$/),
  optedIn: z.boolean(),
  categories: z.object({
    groupInvites: z.boolean(),
    paymentReminders: z.boolean(),
    settlementUpdates: z.boolean(),
  }),
  updatedAt: z.string().datetime(),
});

export type WhatsAppNotificationOptIn = z.infer<typeof whatsappNotificationOptInSchema>;

export type WhatsAppTemplateName =
  | "veil_group_invite_v1"
  | "veil_contribution_reminder_v1"
  | "veil_settlement_completed_v1";

export interface WhatsAppTemplateMessage {
  recipientPhoneE164: string;
  templateName: WhatsAppTemplateName;
  languageCode: string;
  bodyParameters: string[];
  actionUrlParameter?: string;
}

export interface WhatsAppDispatchResult {
  accepted: boolean;
  providerMessageId?: string;
  reason?: string;
}

/** Transport interface for future Meta WhatsApp Cloud API integration. */
export interface WhatsAppCloudTransport {
  sendTemplateMessage(message: WhatsAppTemplateMessage): Promise<WhatsAppDispatchResult>;
}
