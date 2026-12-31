import { z } from "zod";
import type {
  ContributionAttestation,
  ContributionRequest,
  Group,
  GroupMember,
  Invitation,
  Profile,
  Settlement,
  SettlementRecipient,
  SupportedNetwork,
  VerificationStatus,
} from "../schemas/domain";

export type PersistenceMode = "supabase_rls" | "local_dev_in_memory";

export const transactionReferenceSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  groupId: z.string().uuid().nullable(),
  requestId: z.string().min(4).max(128),
  network: z.enum(["bsc", "bsc-testnet"]),
  tokenSymbol: z.string().min(2).max(12),
  direction: z.enum(["sent", "received", "deposit", "withdrawal"]),
  title: z.string().min(1).max(120),
  status: z.enum([
    "prepared",
    "submitting",
    "pending_proof",
    "submitted",
    "confirmed",
    "failed",
    "local_simulated",
  ]),
  isAuthoritative: z.boolean(),
  onChainTxHash: z.string().nullable(),
  createdAt: z.string().datetime(),
});
export type TransactionReference = z.infer<typeof transactionReferenceSchema>;

export interface GroupContributionSummary {
  totalMembers: number;
  verifiedCount: number;
  selfAttestedCount: number;
}

export interface GroupMemberView {
  groupId: string;
  userId: string;
  role: "admin" | "member";
  joinedAt: string;
  displayName: string;
  username: string;
  /** Aggregate status badge only; never exposes peer private amounts. */
  attestationStatus: VerificationStatus;
}

export interface AuthSession {
  userId: string;
  email: string;
  accessToken: string;
}

export interface AuthRepository {
  getSession(): Promise<AuthSession | null>;
  signInWithEmail(email: string, password: string): Promise<AuthSession>;
  signUpWithEmail(input: {
    email: string;
    password: string;
    username: string;
    displayName: string;
  }): Promise<AuthSession>;
  signOut(): Promise<void>;
}

export interface ProfileRepository {
  getProfile(userId: string): Promise<Profile | null>;
  upsertProfile(profile: Profile): Promise<Profile>;
}

export interface GroupRepository {
  listGroups(userId: string): Promise<Group[]>;
  getGroup(groupId: string): Promise<Group | null>;
  createGroup(input: {
    creatorId: string;
    name: string;
    description: string | null;
    contributionTarget: string;
    token: string;
    network: SupportedNetwork;
  }): Promise<Group>;
}

export interface GroupMemberRepository {
  listMembers(groupId: string): Promise<GroupMemberView[]>;
  addMember(input: {
    groupId: string;
    userId: string;
    role: "admin" | "member";
  }): Promise<GroupMember>;
}

export interface InvitationRepository {
  listGroupInvitations(groupId: string): Promise<Invitation[]>;
  createInvitation(input: {
    groupId: string;
    createdBy: string;
    tokenHash: string;
    expiresAt: string;
  }): Promise<Invitation>;
  redeemInvitation(rawToken: string): Promise<{ joined: boolean; groupId: string }>;
}

export interface ContributionRequestRepository {
  listForGroup(groupId: string): Promise<ContributionRequest[]>;
  listPendingForUser(userId: string): Promise<Array<ContributionRequest & { groupName: string }>>;
  createRequest(input: {
    groupId: string;
    createdBy: string;
    amount: string;
    token: string;
    dueAt: string | null;
  }): Promise<ContributionRequest>;
}

export interface ContributionAttestationRepository {
  getGroupSummary(groupId: string): Promise<GroupContributionSummary>;
  getMyAttestation(groupId: string, userId: string): Promise<ContributionAttestation | null>;
  submitSelfAttestation(input: {
    groupId: string;
    requestId?: string | null;
    userId: string;
    evidenceReference: string | null;
  }): Promise<ContributionAttestation>;
}

export interface SettlementRepository {
  listSettlements(groupId: string): Promise<Array<Settlement & { recipients: SettlementRecipient[] }>>;
  createSettlement(input: {
    groupId: string;
    createdBy: string;
    recipients: Array<{ recipientReference: string; amount: string }>;
  }): Promise<Settlement & { recipients: SettlementRecipient[] }>;
}

export interface TransactionReferenceRepository {
  listForUser(userId: string): Promise<TransactionReference[]>;
  recordReference(input: Omit<TransactionReference, "id" | "createdAt">): Promise<TransactionReference>;
}

export interface VeilDataStore {
  readonly mode: PersistenceMode;
  readonly auth: AuthRepository;
  readonly profiles: ProfileRepository;
  readonly groups: GroupRepository;
  readonly members: GroupMemberRepository;
  readonly invitations: InvitationRepository;
  readonly requests: ContributionRequestRepository;
  readonly attestations: ContributionAttestationRepository;
  readonly settlements: SettlementRepository;
  readonly transactions: TransactionReferenceRepository;
}
