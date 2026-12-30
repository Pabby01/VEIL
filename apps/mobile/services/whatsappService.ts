import {
  buildInvitationUrl,
  buildWhatsAppContributionShareUrl,
  buildWhatsAppInviteShareUrl,
  parseAndValidateVeilDeepLink,
  type VeilDeepLinkAction,
} from "@veil/shared";
import * as Linking from "expo-linking";

const DEFAULT_WEB_BASE_URL =
  process.env.EXPO_PUBLIC_VEIL_WEB_BASE_URL ?? "https://veil.example.com";

export async function shareGroupInviteViaWhatsApp(input: {
  groupName: string;
  rawToken: string;
  inviterDisplayName?: string;
}): Promise<boolean> {
  const inviteUrl = buildInvitationUrl({
    webBaseUrl: DEFAULT_WEB_BASE_URL,
    token: input.rawToken,
  });
  const whatsappUrl = buildWhatsAppInviteShareUrl({
    groupName: input.groupName,
    inviteUrl,
    inviterDisplayName: input.inviterDisplayName,
  });
  const canOpen = await Linking.canOpenURL(whatsappUrl);
  if (!canOpen) return false;
  await Linking.openURL(whatsappUrl);
  return true;
}

export async function shareContributionRequestViaWhatsApp(input: {
  groupId: string;
  groupName: string;
  amount: string;
  tokenSymbol: string;
  requestId?: string;
  dueAtIso?: string;
}): Promise<boolean> {
  const deepLinkUrl = `veil://contribute?groupId=${encodeURIComponent(input.groupId)}${
    input.requestId ? `&requestId=${encodeURIComponent(input.requestId)}` : ""
  }`;
  const whatsappUrl = buildWhatsAppContributionShareUrl({
    groupName: input.groupName,
    amount: input.amount,
    tokenSymbol: input.tokenSymbol,
    deepLinkUrl,
    dueAtIso: input.dueAtIso,
  });
  const canOpen = await Linking.canOpenURL(whatsappUrl);
  if (!canOpen) return false;
  await Linking.openURL(whatsappUrl);
  return true;
}

export function validateIncomingVeilUrl(rawUrl: string): VeilDeepLinkAction {
  const webHost = new URL(DEFAULT_WEB_BASE_URL).host;
  return parseAndValidateVeilDeepLink(rawUrl, {
    allowedScheme: "veil",
    allowedWebHost: webHost,
  });
}
