import { AuthenticationError } from "@veil/shared";

export interface AuthenticatedContext {
  userId: string;
  accessToken: string;
}

export interface TokenVerifier {
  verifyBearerToken(token: string): Promise<{ userId: string } | null>;
}

/** Validates an Authorization Bearer header against a Supabase JWT verifier. */
export async function requireAuthenticatedUser(
  authorizationHeader: string | undefined,
  verifier: TokenVerifier
): Promise<AuthenticatedContext> {
  if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
    throw new AuthenticationError("Missing or malformed Bearer authorization header");
  }
  const accessToken = authorizationHeader.slice("Bearer ".length).trim();
  if (!accessToken) {
    throw new AuthenticationError("Empty Bearer token");
  }
  const verified = await verifier.verifyBearerToken(accessToken);
  if (!verified) {
    throw new AuthenticationError("Invalid or expired session token");
  }
  return { userId: verified.userId, accessToken };
}
