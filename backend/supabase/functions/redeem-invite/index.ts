/**
 * Supabase Edge Function: redeem-invite
 * Validates a WhatsApp/web invitation token by SHA-256 hash, checks expiry and
 * revocation, and enrolls the authenticated Supabase user into `group_members`.
 *
 * NOTE: Designed for Deno Edge Runtime (`supabase functions serve/deploy`).
 */

// @ts-expect-error Deno global exists in Supabase Edge Runtime
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
// @ts-expect-error Deno global exists in Supabase Edge Runtime
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const TOKEN_REGEX = /^[A-Za-z0-9_-]{24,128}$/;

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// @ts-expect-error Deno.serve exists in Supabase Edge Runtime
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return json(500, { error: "Server configuration missing" });
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return json(401, { error: "Missing bearer token" });
  }

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      authorization: authHeader,
      apikey: SUPABASE_SERVICE_ROLE_KEY,
    },
  });
  if (!userRes.ok) {
    return json(401, { error: "Invalid session token" });
  }
  const user = (await userRes.json()) as { id: string };

  const body = (await req.json().catch(() => null)) as { token?: string } | null;
  const rawToken = body?.token ?? "";
  if (!TOKEN_REGEX.test(rawToken)) {
    return json(400, { error: "Invalid invitation token format" });
  }

  const tokenHash = await sha256Hex(rawToken);
  const inviteRes = await fetch(
    `${SUPABASE_URL}/rest/v1/invitations?token_hash=eq.${tokenHash}&select=id,group_id,expires_at,revoked_at`,
    {
      headers: {
        authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        apikey: SUPABASE_SERVICE_ROLE_KEY,
      },
    }
  );
  const invites = (await inviteRes.json()) as Array<{
    id: string;
    group_id: string;
    expires_at: string;
    revoked_at: string | null;
  }>;
  const invite = invites[0];
  if (!invite) {
    return json(404, { error: "Invitation not found" });
  }
  if (invite.revoked_at) {
    return json(410, { error: "Invitation revoked" });
  }
  if (new Date(invite.expires_at).getTime() <= Date.now()) {
    return json(410, { error: "Invitation expired" });
  }

  const upsertRes = await fetch(`${SUPABASE_URL}/rest/v1/group_members`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      "content-type": "application/json",
      prefer: "resolution=ignore-duplicates,return=representation",
    },
    body: JSON.stringify({
      group_id: invite.group_id,
      user_id: user.id,
      role: "member",
    }),
  });

  if (!upsertRes.ok) {
    return json(500, { error: "Failed to join group" });
  }

  return json(200, { joined: true, groupId: invite.group_id });
});
