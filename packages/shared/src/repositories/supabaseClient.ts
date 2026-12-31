import { AuthenticationError, NetworkError, ValidationError } from "../errors/VeilError";
import type {
  ContributionAttestation,
  ContributionRequest,
  Group,
  Invitation,
  Profile,
  Settlement,
  SettlementRecipient,
} from "../schemas/domain";
import { hashInvitationToken } from "../whatsapp/deepLinks";
import type {
  AuthSession,
  GroupContributionSummary,
  GroupMemberView,
  TransactionReference,
  VeilDataStore,
} from "./types";

export interface SupabaseRlsClientConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  fetchImpl?: typeof fetch;
}

/**
 * Client-safe Supabase REST + Auth repository backed strictly by the public
 * `anon` key and the signed-in user's JWT. Never holds a service-role key and
 * relies on PostgreSQL Row Level Security (RLS) for every query.
 */
export class SupabaseRlsDataStore implements VeilDataStore {
  readonly mode = "supabase_rls" as const;

  private readonly url: string;
  private readonly anonKey: string;
  private readonly fetchImpl: typeof fetch;
  private session: AuthSession | null = null;

  constructor(config: SupabaseRlsClientConfig) {
    this.url = config.supabaseUrl.replace(/\/+$/, "");
    this.anonKey = config.supabaseAnonKey;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  setSession(session: AuthSession | null): void {
    this.session = session;
  }

  private async request<T>(
    path: string,
    init: RequestInit & { requireAuth?: boolean } = {}
  ): Promise<T> {
    if (init.requireAuth && !this.session?.accessToken) {
      throw new AuthenticationError("Sign in to access VEIL groups and requests");
    }

    const res = await this.fetchImpl(`${this.url}${path}`, {
      ...init,
      headers: {
        apikey: this.anonKey,
        "content-type": "application/json",
        ...(this.session?.accessToken
          ? { authorization: `Bearer ${this.session.accessToken}` }
          : {}),
        ...(init.headers ?? {}),
      },
    });

    const text = await res.text();
    const json = text ? (JSON.parse(text) as unknown) : null;
    if (!res.ok) {
      const message =
        typeof json === "object" && json && "message" in json
          ? String((json as { message: unknown }).message)
          : `Supabase request failed (${res.status})`;
      if (res.status === 401) throw new AuthenticationError(message);
      throw new NetworkError(message, undefined, res.status);
    }
    return json as T;
  }

  readonly auth = {
    getSession: async () => this.session,
    signInWithEmail: async (email: string, password: string): Promise<AuthSession> => {
      const data = await this.request<{
        access_token: string;
        user: { id: string; email?: string };
      }>("/auth/v1/token?grant_type=password", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      this.session = {
        userId: data.user.id,
        email: data.user.email ?? email,
        accessToken: data.access_token,
      };
      return this.session;
    },
    signUpWithEmail: async (input: {
      email: string;
      password: string;
      username: string;
      displayName: string;
    }): Promise<AuthSession> => {
      const data = await this.request<{
        access_token?: string;
        user?: { id: string; email?: string };
      }>("/auth/v1/signup", {
        method: "POST",
        body: JSON.stringify({ email: input.email, password: input.password }),
      });
      if (!data.access_token || !data.user) {
        throw new ValidationError(
          "Account created. Please confirm your email before signing in."
        );
      }
      this.session = {
        userId: data.user.id,
        email: data.user.email ?? input.email,
        accessToken: data.access_token,
      };
      await this.profiles.upsertProfile({
        id: data.user.id,
        username: input.username,
        displayName: input.displayName,
        avatarUrl: null,
      });
      return this.session;
    },
    signOut: async () => {
      this.session = null;
    },
  };

  readonly profiles = {
    getProfile: async (userId: string): Promise<Profile | null> => {
      const rows = await this.request<
        Array<{ id: string; username: string; display_name: string; avatar_url: string | null }>
      >(`/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=*`, {
        requireAuth: true,
      });
      const r = rows[0];
      return r
        ? {
            id: r.id,
            username: r.username,
            displayName: r.display_name,
            avatarUrl: r.avatar_url,
          }
        : null;
    },
    upsertProfile: async (profile: Profile): Promise<Profile> => {
      const rows = await this.request<
        Array<{ id: string; username: string; display_name: string; avatar_url: string | null }>
      >("/rest/v1/profiles", {
        method: "POST",
        requireAuth: true,
        headers: { prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({
          id: profile.id,
          username: profile.username,
          display_name: profile.displayName,
          avatar_url: profile.avatarUrl,
        }),
      });
      const r = rows[0]!;
      return {
        id: r.id,
        username: r.username,
        displayName: r.display_name,
        avatarUrl: r.avatar_url,
      };
    },
  };

  readonly groups = {
    listGroups: async (_userId: string): Promise<Group[]> => {
      const rows = await this.request<
        Array<{
          id: string;
          name: string;
          description: string | null;
          creator_id: string;
          contribution_target: string | number;
          token: string;
          network: "bsc" | "bsc-testnet";
          status: Group["status"];
          created_at: string;
        }>
      >("/rest/v1/groups?select=*&order=created_at.desc", { requireAuth: true });
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        creatorId: r.creator_id,
        contributionTarget: String(r.contribution_target),
        token: r.token,
        network: r.network,
        status: r.status,
        createdAt: r.created_at,
      }));
    },
    getGroup: async (groupId: string): Promise<Group | null> => {
      const rows = await this.request<
        Array<{
          id: string;
          name: string;
          description: string | null;
          creator_id: string;
          contribution_target: string | number;
          token: string;
          network: "bsc" | "bsc-testnet";
          status: Group["status"];
          created_at: string;
        }>
      >(`/rest/v1/groups?id=eq.${encodeURIComponent(groupId)}&select=*`, {
        requireAuth: true,
      });
      const r = rows[0];
      return r
        ? {
            id: r.id,
            name: r.name,
            description: r.description,
            creatorId: r.creator_id,
            contributionTarget: String(r.contribution_target),
            token: r.token,
            network: r.network,
            status: r.status,
            createdAt: r.created_at,
          }
        : null;
    },
    createGroup: async (input: {
      creatorId: string;
      name: string;
      description: string | null;
      contributionTarget: string;
      token: string;
      network: "bsc" | "bsc-testnet";
    }): Promise<Group> => {
      const rows = await this.request<
        Array<{
          id: string;
          name: string;
          description: string | null;
          creator_id: string;
          contribution_target: string | number;
          token: string;
          network: "bsc" | "bsc-testnet";
          status: Group["status"];
          created_at: string;
        }>
      >("/rest/v1/groups", {
        method: "POST",
        requireAuth: true,
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          creator_id: input.creatorId,
          name: input.name,
          description: input.description,
          contribution_target: input.contributionTarget,
          token: input.token,
          network: input.network,
        }),
      });
      const r = rows[0]!;
      await this.members.addMember({
        groupId: r.id,
        userId: input.creatorId,
        role: "admin",
      });
      return {
        id: r.id,
        name: r.name,
        description: r.description,
        creatorId: r.creator_id,
        contributionTarget: String(r.contribution_target),
        token: r.token,
        network: r.network,
        status: r.status,
        createdAt: r.created_at,
      };
    },
  };

  readonly members = {
    listMembers: async (groupId: string): Promise<GroupMemberView[]> => {
      const rows = await this.request<
        Array<{
          group_id: string;
          user_id: string;
          role: "admin" | "member";
          joined_at: string;
          profiles?: { username: string; display_name: string } | null;
        }>
      >(
        `/rest/v1/group_members?group_id=eq.${encodeURIComponent(groupId)}&select=group_id,user_id,role,joined_at,profiles(username,display_name)`,
        { requireAuth: true }
      );
      return rows.map((r) => ({
        groupId: r.group_id,
        userId: r.user_id,
        role: r.role,
        joinedAt: r.joined_at,
        username: r.profiles?.username ?? "member",
        displayName: r.profiles?.display_name ?? "Group Member",
        attestationStatus: "pending",
      }));
    },
    addMember: async (input: {
      groupId: string;
      userId: string;
      role: "admin" | "member";
    }) => {
      const rows = await this.request<
        Array<{
          group_id: string;
          user_id: string;
          role: "admin" | "member";
          joined_at: string;
        }>
      >("/rest/v1/group_members", {
        method: "POST",
        requireAuth: true,
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          group_id: input.groupId,
          user_id: input.userId,
          role: input.role,
        }),
      });
      const r = rows[0]!;
      return {
        groupId: r.group_id,
        userId: r.user_id,
        role: r.role,
        joinedAt: r.joined_at,
      };
    },
  };

  readonly invitations = {
    listGroupInvitations: async (groupId: string): Promise<Invitation[]> => {
      const rows = await this.request<
        Array<{
          id: string;
          group_id: string;
          token_hash: string;
          expires_at: string;
          revoked_at: string | null;
        }>
      >(`/rest/v1/invitations?group_id=eq.${encodeURIComponent(groupId)}&select=*`, {
        requireAuth: true,
      });
      return rows.map((r) => ({
        id: r.id,
        groupId: r.group_id,
        tokenHash: r.token_hash,
        expiresAt: r.expires_at,
        revokedAt: r.revoked_at,
      }));
    },
    createInvitation: async (input: {
      groupId: string;
      createdBy: string;
      tokenHash: string;
      expiresAt: string;
    }): Promise<Invitation> => {
      const rows = await this.request<
        Array<{
          id: string;
          group_id: string;
          token_hash: string;
          expires_at: string;
          revoked_at: string | null;
        }>
      >("/rest/v1/invitations", {
        method: "POST",
        requireAuth: true,
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          group_id: input.groupId,
          created_by: input.createdBy,
          token_hash: input.tokenHash,
          expires_at: input.expiresAt,
        }),
      });
      const r = rows[0]!;
      return {
        id: r.id,
        groupId: r.group_id,
        tokenHash: r.token_hash,
        expiresAt: r.expires_at,
        revokedAt: r.revoked_at,
      };
    },
    redeemInvitation: async (rawToken: string) => {
      hashInvitationToken(rawToken);
      return this.request<{ joined: boolean; groupId: string }>(
        "/functions/v1/redeem-invite",
        {
          method: "POST",
          requireAuth: true,
          body: JSON.stringify({ token: rawToken }),
        }
      );
    },
  };

  readonly requests = {
    listForGroup: async (groupId: string): Promise<ContributionRequest[]> => {
      const rows = await this.request<
        Array<{
          id: string;
          group_id: string;
          amount: string | number;
          token: string;
          due_at: string | null;
          status: ContributionRequest["status"];
        }>
      >(
        `/rest/v1/contribution_requests?group_id=eq.${encodeURIComponent(groupId)}&select=*&order=created_at.desc`,
        { requireAuth: true }
      );
      return rows.map((r) => ({
        id: r.id,
        groupId: r.group_id,
        amount: String(r.amount),
        token: r.token,
        dueAt: r.due_at,
        status: r.status,
      }));
    },
    listPendingForUser: async (_userId: string) => {
      const rows = await this.request<
        Array<{
          id: string;
          group_id: string;
          amount: string | number;
          token: string;
          due_at: string | null;
          status: ContributionRequest["status"];
          groups?: { name: string } | null;
        }>
      >("/rest/v1/contribution_requests?status=eq.open&select=*,groups(name)", {
        requireAuth: true,
      });
      return rows.map((r) => ({
        id: r.id,
        groupId: r.group_id,
        amount: String(r.amount),
        token: r.token,
        dueAt: r.due_at,
        status: r.status,
        groupName: r.groups?.name ?? "Private Group",
      }));
    },
    createRequest: async (input: {
      groupId: string;
      createdBy: string;
      amount: string;
      token: string;
      dueAt: string | null;
    }): Promise<ContributionRequest> => {
      const rows = await this.request<
        Array<{
          id: string;
          group_id: string;
          amount: string | number;
          token: string;
          due_at: string | null;
          status: ContributionRequest["status"];
        }>
      >("/rest/v1/contribution_requests", {
        method: "POST",
        requireAuth: true,
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          group_id: input.groupId,
          created_by: input.createdBy,
          amount: input.amount,
          token: input.token,
          due_at: input.dueAt,
        }),
      });
      const r = rows[0]!;
      return {
        id: r.id,
        groupId: r.group_id,
        amount: String(r.amount),
        token: r.token,
        dueAt: r.due_at,
        status: r.status,
      };
    },
  };

  readonly attestations = {
    getGroupSummary: async (groupId: string): Promise<GroupContributionSummary> => {
      const rows = await this.request<
        Array<{ total_members: number; verified_count: number; self_attested_count: number }>
      >("/rest/v1/rpc/get_group_contribution_summary", {
        method: "POST",
        requireAuth: true,
        body: JSON.stringify({ target_group_id: groupId }),
      });
      const r = rows[0];
      return {
        totalMembers: Number(r?.total_members ?? 0),
        verifiedCount: Number(r?.verified_count ?? 0),
        selfAttestedCount: Number(r?.self_attested_count ?? 0),
      };
    },
    getMyAttestation: async (
      groupId: string,
      userId: string
    ): Promise<ContributionAttestation | null> => {
      const rows = await this.request<
        Array<{
          id: string;
          group_id: string;
          user_id: string;
          verification_status: ContributionAttestation["verificationStatus"];
          confirmed_at: string | null;
          evidence_reference: string | null;
        }>
      >(
        `/rest/v1/contribution_attestations?group_id=eq.${encodeURIComponent(groupId)}&user_id=eq.${encodeURIComponent(userId)}&select=*`,
        { requireAuth: true }
      );
      const r = rows[0];
      return r
        ? {
            id: r.id,
            groupId: r.group_id,
            userId: r.user_id,
            verificationStatus: r.verification_status,
            confirmedAt: r.confirmed_at,
            evidenceReference: r.evidence_reference,
          }
        : null;
    },
    submitSelfAttestation: async (input: {
      groupId: string;
      requestId?: string | null;
      userId: string;
      evidenceReference: string | null;
    }): Promise<ContributionAttestation> => {
      const rows = await this.request<
        Array<{
          id: string;
          group_id: string;
          user_id: string;
          verification_status: ContributionAttestation["verificationStatus"];
          confirmed_at: string | null;
          evidence_reference: string | null;
        }>
      >("/rest/v1/contribution_attestations", {
        method: "POST",
        requireAuth: true,
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          group_id: input.groupId,
          request_id: input.requestId ?? null,
          user_id: input.userId,
          verification_status: "self_attested",
          evidence_reference: input.evidenceReference,
        }),
      });
      const r = rows[0]!;
      return {
        id: r.id,
        groupId: r.group_id,
        userId: r.user_id,
        verificationStatus: r.verification_status,
        confirmedAt: r.confirmed_at,
        evidenceReference: r.evidence_reference,
      };
    },
  };

  readonly settlements = {
    listSettlements: async (
      groupId: string
    ): Promise<Array<Settlement & { recipients: SettlementRecipient[] }>> => {
      const rows = await this.request<
        Array<{
          id: string;
          group_id: string;
          created_by: string;
          status: Settlement["status"];
          created_at: string;
          settlement_recipients?: Array<{
            id: string;
            settlement_id: string;
            recipient_reference: string;
            amount: string | number;
          }>;
        }>
      >(
        `/rest/v1/settlements?group_id=eq.${encodeURIComponent(groupId)}&select=*,settlement_recipients(*)`,
        { requireAuth: true }
      );
      return rows.map((r) => ({
        id: r.id,
        groupId: r.group_id,
        createdBy: r.created_by,
        status: r.status,
        createdAt: r.created_at,
        recipients: (r.settlement_recipients ?? []).map((rec) => ({
          id: rec.id,
          settlementId: rec.settlement_id,
          recipientReference: rec.recipient_reference,
          amount: String(rec.amount),
        })),
      }));
    },
    createSettlement: async (input: {
      groupId: string;
      createdBy: string;
      recipients: Array<{ recipientReference: string; amount: string }>;
    }): Promise<Settlement & { recipients: SettlementRecipient[] }> => {
      const rows = await this.request<
        Array<{
          id: string;
          group_id: string;
          created_by: string;
          status: Settlement["status"];
          created_at: string;
        }>
      >("/rest/v1/settlements", {
        method: "POST",
        requireAuth: true,
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          group_id: input.groupId,
          created_by: input.createdBy,
          status: "draft",
        }),
      });
      const settlement = rows[0]!;
      const recRows = await this.request<
        Array<{
          id: string;
          settlement_id: string;
          recipient_reference: string;
          amount: string | number;
        }>
      >("/rest/v1/settlement_recipients", {
        method: "POST",
        requireAuth: true,
        headers: { prefer: "return=representation" },
        body: JSON.stringify(
          input.recipients.map((rec) => ({
            settlement_id: settlement.id,
            recipient_reference: rec.recipientReference,
            amount: rec.amount,
          }))
        ),
      });
      return {
        id: settlement.id,
        groupId: settlement.group_id,
        createdBy: settlement.created_by,
        status: settlement.status,
        createdAt: settlement.created_at,
        recipients: recRows.map((rec) => ({
          id: rec.id,
          settlementId: rec.settlement_id,
          recipientReference: rec.recipient_reference,
          amount: String(rec.amount),
        })),
      };
    },
  };

  readonly transactions = {
    listForUser: async (userId: string): Promise<TransactionReference[]> => {
      const rows = await this.request<
        Array<{
          id: string;
          user_id: string;
          group_id: string | null;
          request_id: string;
          network: "bsc" | "bsc-testnet";
          token_symbol: string;
          direction: TransactionReference["direction"];
          title: string;
          status: TransactionReference["status"];
          is_authoritative: boolean;
          on_chain_tx_hash: string | null;
          created_at: string;
        }>
      >(
        `/rest/v1/transaction_references?user_id=eq.${encodeURIComponent(userId)}&select=*&order=created_at.desc`,
        { requireAuth: true }
      );
      return rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        groupId: r.group_id,
        requestId: r.request_id,
        network: r.network,
        tokenSymbol: r.token_symbol,
        direction: r.direction,
        title: r.title,
        status: r.status,
        isAuthoritative: r.is_authoritative,
        onChainTxHash: r.on_chain_tx_hash,
        createdAt: r.created_at,
      }));
    },
    recordReference: async (
      input: Omit<TransactionReference, "id" | "createdAt">
    ): Promise<TransactionReference> => {
      const rows = await this.request<
        Array<{
          id: string;
          user_id: string;
          group_id: string | null;
          request_id: string;
          network: "bsc" | "bsc-testnet";
          token_symbol: string;
          direction: TransactionReference["direction"];
          title: string;
          status: TransactionReference["status"];
          is_authoritative: boolean;
          on_chain_tx_hash: string | null;
          created_at: string;
        }>
      >("/rest/v1/transaction_references", {
        method: "POST",
        requireAuth: true,
        headers: { prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({
          user_id: input.userId,
          group_id: input.groupId,
          request_id: input.requestId,
          network: input.network,
          token_symbol: input.tokenSymbol,
          direction: input.direction,
          title: input.title,
          status: input.status,
          is_authoritative: input.isAuthoritative,
          on_chain_tx_hash: input.onChainTxHash,
        }),
      });
      const r = rows[0]!;
      return {
        id: r.id,
        userId: r.user_id,
        groupId: r.group_id,
        requestId: r.request_id,
        network: r.network,
        tokenSymbol: r.token_symbol,
        direction: r.direction,
        title: r.title,
        status: r.status,
        isAuthoritative: r.is_authoritative,
        onChainTxHash: r.on_chain_tx_hash,
        createdAt: r.created_at,
      };
    },
  };
}
