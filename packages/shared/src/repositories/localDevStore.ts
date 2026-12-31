import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";
import { ValidationError } from "../errors/VeilError";
import type {
  ContributionAttestation,
  ContributionRequest,
  Group,
  GroupMember,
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

function makeUuid(seed: string): string {
  const h = bytesToHex(sha256(utf8ToBytes(seed)));
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * Explicit Local Development Data Store.
 * Used strictly when Supabase URL/anon credentials are not configured.
 * Never claims live database persistence or authoritative blockchain confirmations.
 */
export class LocalDevDataStore implements VeilDataStore {
  readonly mode = "local_dev_in_memory" as const;

  private seq = 1;
  private session: AuthSession | null = {
    userId: "10000000-0000-4000-8000-000000000001",
    email: "maya@veil.local",
    accessToken: "local-dev-session-token",
  };

  private readonly profileMap = new Map<string, Profile>();
  private readonly groupMap = new Map<string, Group>();
  private readonly memberList: GroupMember[] = [];
  private readonly inviteList: Invitation[] = [];
  private readonly requestList: ContributionRequest[] = [];
  private readonly attestationList: ContributionAttestation[] = [];
  private readonly settlementList: Array<Settlement & { recipients: SettlementRecipient[] }> = [];
  private readonly txList: TransactionReference[] = [];

  constructor() {
    this.seedDefaults();
  }

  private seedDefaults(): void {
    const mayaId = "10000000-0000-4000-8000-000000000001";
    const liamId = "10000000-0000-4000-8000-000000000002";
    const amaraId = "10000000-0000-4000-8000-000000000003";

    this.profileMap.set(mayaId, {
      id: mayaId,
      username: "maya_chen",
      displayName: "Maya Chen",
      avatarUrl: null,
    });
    this.profileMap.set(liamId, {
      id: liamId,
      username: "liam_oconnor",
      displayName: "Liam O'Connor",
      avatarUrl: null,
    });
    this.profileMap.set(amaraId, {
      id: amaraId,
      username: "amara_kofi",
      displayName: "Amara Kofi",
      avatarUrl: null,
    });

    const lisbonId = "20000000-0000-4000-8000-000000000001";
    const ramenId = "20000000-0000-4000-8000-000000000002";
    const nowIso = new Date().toISOString();

    this.groupMap.set(lisbonId, {
      id: lisbonId,
      name: "Lisbon Villa",
      description: "Shared summer stay & private group expenses",
      creatorId: mayaId,
      contributionTarget: "2400.00",
      token: "USDC",
      network: "bsc-testnet",
      status: "active",
      createdAt: nowIso,
    });
    this.groupMap.set(ramenId, {
      id: ramenId,
      name: "Friday Ramen Club",
      description: "Weekly dinner splits with friends",
      creatorId: liamId,
      contributionTarget: "170.00",
      token: "USDC",
      network: "bsc-testnet",
      status: "active",
      createdAt: nowIso,
    });

    this.memberList.push(
      { groupId: lisbonId, userId: mayaId, role: "admin", joinedAt: nowIso },
      { groupId: lisbonId, userId: liamId, role: "member", joinedAt: nowIso },
      { groupId: lisbonId, userId: amaraId, role: "member", joinedAt: nowIso },
      { groupId: ramenId, userId: liamId, role: "admin", joinedAt: nowIso },
      { groupId: ramenId, userId: mayaId, role: "member", joinedAt: nowIso }
    );

    this.requestList.push(
      {
        id: "30000000-0000-4000-8000-000000000001",
        groupId: ramenId,
        amount: "42.50",
        token: "USDC",
        dueAt: null,
        status: "open",
      },
      {
        id: "30000000-0000-4000-8000-000000000002",
        groupId: lisbonId,
        amount: "480.00",
        token: "USDC",
        dueAt: null,
        status: "open",
      }
    );

    this.attestationList.push(
      {
        id: "40000000-0000-4000-8000-000000000001",
        groupId: lisbonId,
        userId: mayaId,
        verificationStatus: "self_attested",
        confirmedAt: null,
        evidenceReference: "local_dev_sample_attestation",
      },
      {
        id: "40000000-0000-4000-8000-000000000002",
        groupId: lisbonId,
        userId: liamId,
        verificationStatus: "self_attested",
        confirmedAt: null,
        evidenceReference: null,
      }
    );

    this.txList.push({
      id: "50000000-0000-4000-8000-000000000001",
      userId: mayaId,
      groupId: lisbonId,
      requestId: "local_sample_req_001",
      network: "bsc-testnet",
      tokenSymbol: "USDC",
      direction: "sent",
      title: "Lisbon Villa · Local Dev Workflow Sample",
      status: "local_simulated",
      isAuthoritative: false,
      onChainTxHash: null,
      createdAt: nowIso,
    });
  }

  readonly auth = {
    getSession: async () => this.session,
    signInWithEmail: async (email: string, password: string): Promise<AuthSession> => {
      if (!email.includes("@") || password.length < 6) {
        throw new ValidationError("Enter a valid email and password (min 6 characters)");
      }
      const userId =
        email.toLowerCase() === "maya@veil.local"
          ? "10000000-0000-4000-8000-000000000001"
          : makeUuid(`local-user:${email.toLowerCase()}`);
      if (!this.profileMap.has(userId)) {
        const prefix = email.split("@")[0]?.replace(/[^a-z0-9_]/gi, "_").toLowerCase() || "user";
        this.profileMap.set(userId, {
          id: userId,
          username: prefix.slice(0, 24).padEnd(3, "0"),
          displayName: prefix,
          avatarUrl: null,
        });
      }
      this.session = { userId, email, accessToken: `local-dev-${userId}` };
      return this.session;
    },
    signUpWithEmail: async (input: {
      email: string;
      password: string;
      username: string;
      displayName: string;
    }): Promise<AuthSession> => {
      if (!input.email.includes("@") || input.password.length < 6) {
        throw new ValidationError("Enter a valid email and password (min 6 characters)");
      }
      const userId = makeUuid(`local-user:${input.email.toLowerCase()}`);
      this.profileMap.set(userId, {
        id: userId,
        username: input.username,
        displayName: input.displayName,
        avatarUrl: null,
      });
      this.session = { userId, email: input.email, accessToken: `local-dev-${userId}` };
      return this.session;
    },
    signOut: async () => {
      this.session = null;
    },
  };

  readonly profiles = {
    getProfile: async (userId: string) => this.profileMap.get(userId) ?? null,
    upsertProfile: async (profile: Profile) => {
      this.profileMap.set(profile.id, profile);
      return profile;
    },
  };

  readonly groups = {
    listGroups: async (userId: string) => {
      const memberGroupIds = new Set(
        this.memberList.filter((m) => m.userId === userId).map((m) => m.groupId)
      );
      return Array.from(this.groupMap.values()).filter(
        (g) => g.creatorId === userId || memberGroupIds.has(g.id)
      );
    },
    getGroup: async (groupId: string) => this.groupMap.get(groupId) ?? null,
    createGroup: async (input: {
      creatorId: string;
      name: string;
      description: string | null;
      contributionTarget: string;
      token: string;
      network: "bsc" | "bsc-testnet";
    }): Promise<Group> => {
      const id = makeUuid(`group:${++this.seq}:${input.name}`);
      const nowIso = new Date().toISOString();
      const group: Group = {
        id,
        name: input.name,
        description: input.description,
        creatorId: input.creatorId,
        contributionTarget: input.contributionTarget,
        token: input.token,
        network: input.network,
        status: "active",
        createdAt: nowIso,
      };
      this.groupMap.set(id, group);
      this.memberList.push({
        groupId: id,
        userId: input.creatorId,
        role: "admin",
        joinedAt: nowIso,
      });
      return group;
    },
  };

  readonly members = {
    listMembers: async (groupId: string): Promise<GroupMemberView[]> => {
      return this.memberList
        .filter((m) => m.groupId === groupId)
        .map((m) => {
          const profile = this.profileMap.get(m.userId);
          const att = this.attestationList.find(
            (a) => a.groupId === groupId && a.userId === m.userId
          );
          return {
            ...m,
            username: profile?.username ?? "member",
            displayName: profile?.displayName ?? "Member",
            attestationStatus: att?.verificationStatus ?? "pending",
          };
        });
    },
    addMember: async (input: { groupId: string; userId: string; role: "admin" | "member" }) => {
      const existing = this.memberList.find(
        (m) => m.groupId === input.groupId && m.userId === input.userId
      );
      if (existing) return existing;
      const member: GroupMember = {
        ...input,
        joinedAt: new Date().toISOString(),
      };
      this.memberList.push(member);
      return member;
    },
  };

  readonly invitations = {
    listGroupInvitations: async (groupId: string) =>
      this.inviteList.filter((i) => i.groupId === groupId),
    createInvitation: async (input: {
      groupId: string;
      createdBy: string;
      tokenHash: string;
      expiresAt: string;
    }): Promise<Invitation> => {
      const inv: Invitation = {
        id: makeUuid(`invite:${++this.seq}:${input.tokenHash}`),
        groupId: input.groupId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        revokedAt: null,
      };
      this.inviteList.push(inv);
      return inv;
    },
    redeemInvitation: async (rawToken: string) => {
      const tokenHash = hashInvitationToken(rawToken);
      const found = this.inviteList.find((i) => i.tokenHash === tokenHash);
      if (!found) {
        throw new ValidationError("Invitation not found in local dev store");
      }
      if (found.revokedAt || new Date(found.expiresAt).getTime() <= Date.now()) {
        throw new ValidationError("Invitation expired or revoked");
      }
      if (this.session) {
        await this.members.addMember({
          groupId: found.groupId,
          userId: this.session.userId,
          role: "member",
        });
      }
      return { joined: true, groupId: found.groupId };
    },
  };

  readonly requests = {
    listForGroup: async (groupId: string) =>
      this.requestList.filter((r) => r.groupId === groupId),
    listPendingForUser: async (userId: string) => {
      const memberGroups = await this.groups.listGroups(userId);
      const groupById = new Map(memberGroups.map((g) => [g.id, g.name]));
      return this.requestList
        .filter((r) => r.status === "open" && groupById.has(r.groupId))
        .map((r) => ({ ...r, groupName: groupById.get(r.groupId) ?? "Group" }));
    },
    createRequest: async (input: {
      groupId: string;
      createdBy: string;
      amount: string;
      token: string;
      dueAt: string | null;
    }): Promise<ContributionRequest> => {
      const req: ContributionRequest = {
        id: makeUuid(`req:${++this.seq}:${input.groupId}`),
        groupId: input.groupId,
        amount: input.amount,
        token: input.token,
        dueAt: input.dueAt,
        status: "open",
      };
      this.requestList.unshift(req);
      return req;
    },
  };

  readonly attestations = {
    getGroupSummary: async (groupId: string): Promise<GroupContributionSummary> => {
      const totalMembers = this.memberList.filter((m) => m.groupId === groupId).length;
      const groupAtts = this.attestationList.filter((a) => a.groupId === groupId);
      return {
        totalMembers,
        verifiedCount: groupAtts.filter((a) => a.verificationStatus === "verified").length,
        selfAttestedCount: groupAtts.filter((a) => a.verificationStatus === "self_attested").length,
      };
    },
    getMyAttestation: async (groupId: string, userId: string) =>
      this.attestationList.find((a) => a.groupId === groupId && a.userId === userId) ?? null,
    submitSelfAttestation: async (input: {
      groupId: string;
      requestId?: string | null;
      userId: string;
      evidenceReference: string | null;
    }): Promise<ContributionAttestation> => {
      const att: ContributionAttestation = {
        id: makeUuid(`att:${++this.seq}:${input.userId}`),
        groupId: input.groupId,
        userId: input.userId,
        verificationStatus: "self_attested",
        confirmedAt: null,
        evidenceReference: input.evidenceReference,
      };
      this.attestationList.push(att);
      return att;
    },
  };

  readonly settlements = {
    listSettlements: async (groupId: string) =>
      this.settlementList.filter((s) => s.groupId === groupId),
    createSettlement: async (input: {
      groupId: string;
      createdBy: string;
      recipients: Array<{ recipientReference: string; amount: string }>;
    }) => {
      const settlementId = makeUuid(`settle:${++this.seq}:${input.groupId}`);
      const item: Settlement & { recipients: SettlementRecipient[] } = {
        id: settlementId,
        groupId: input.groupId,
        createdBy: input.createdBy,
        status: "draft",
        createdAt: new Date().toISOString(),
        recipients: input.recipients.map((r, idx) => ({
          id: makeUuid(`settle_rec:${settlementId}:${idx}`),
          settlementId,
          recipientReference: r.recipientReference,
          amount: r.amount,
        })),
      };
      this.settlementList.unshift(item);
      return item;
    },
  };

  readonly transactions = {
    listForUser: async (userId: string) =>
      this.txList.filter((t) => t.userId === userId),
    recordReference: async (
      input: Omit<TransactionReference, "id" | "createdAt">
    ): Promise<TransactionReference> => {
      const ref: TransactionReference = {
        ...input,
        id: makeUuid(`txref:${++this.seq}:${input.requestId}`),
        createdAt: new Date().toISOString(),
      };
      this.txList.unshift(ref);
      return ref;
    },
  };
}
