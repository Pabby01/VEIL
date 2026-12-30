# VEIL WhatsApp Integration Architecture

## Phase 1 (Implemented Foundation — Zero Credentials Required)
- **Universal Invitation Links:** `https://<VEIL_WEB_BASE_URL>/invite/<token>` + native deep link `veil://invite?token=<token>`.
- **WhatsApp Sharing:** `buildWhatsAppInviteShareUrl` and `buildWhatsAppContributionShareUrl` in `@veil/shared/whatsapp` generate `https://wa.me/?text=...` links opened via React Native `Linking.openURL` or browser navigation.
- **Security Rules:**
  - Raw invitation tokens (`24–128` base64url chars) are hashed via SHA-256 (`hashInvitationToken`) before storing in `public.invitations.token_hash`.
  - Incoming links are validated strictly by `parseAndValidateVeilDeepLink` against allowlisted scheme/host and regex patterns.
  - WhatsApp messages **never** contain private keys, seeds, Pay Addresses, or member balances.

## Phase 2 (Planned — WhatsApp Cloud API)
Contracts are pre-defined in `packages/shared/src/whatsapp/cloudApiContract.ts`:
- `WhatsAppNotificationOptIn`: explicit per-user opt-in flags (`groupInvites`, `paymentReminders`, `settlementUpdates`) with SHA-256 hashed phone numbers.
- `WhatsAppTemplateName`: approved template identifiers (`veil_group_invite_v1`, `veil_contribution_reminder_v1`, `veil_settlement_completed_v1`).
- `WhatsAppCloudTransport`: backend-only interface (to be backed by Meta Graph API using `WHATSAPP_CLOUD_API_TOKEN` & `WHATSAPP_PHONE_NUMBER_ID` in Supabase Edge Functions).
