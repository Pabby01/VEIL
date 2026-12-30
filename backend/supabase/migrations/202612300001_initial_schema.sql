-- =============================================================================
-- VEIL Social Private-Payments Schema (Supabase / PostgreSQL)
-- Privacy-first: NO private keys, seeds, mnemonics, or raw Anoma resource
-- ciphertexts are stored here. Individual contribution amounts are never
-- exposed to group peers via shared tables.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,32}$'),
  display_name text not null check (char_length(trim(display_name)) between 1 and 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  description text check (description is null or char_length(description) <= 500),
  creator_id uuid not null references public.profiles (id) on delete restrict,
  contribution_target numeric(38, 18) not null check (contribution_target > 0),
  token text not null check (token ~ '^[A-Z0-9]{2,12}$'),
  network text not null check (network in ('bsc', 'bsc-testnet')),
  status text not null default 'active' check (status in ('active', 'paused', 'settled', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at)
);

create table if not exists public.contribution_requests (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete restrict,
  amount numeric(38, 18) not null check (amount > 0),
  token text not null check (token ~ '^[A-Z0-9]{2,12}$'),
  due_at timestamptz,
  status text not null default 'open' check (status in ('open', 'fulfilled', 'cancelled', 'expired')),
  created_at timestamptz not null default now()
);

-- Privacy rule: deliberately contains NO per-user contribution amount column.
-- `evidence_reference` is an opaque hash/reference and is restricted so peers
-- cannot inspect another member's transaction metadata.
create table if not exists public.contribution_attestations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  request_id uuid references public.contribution_requests (id) on delete set null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'self_attested', 'verified', 'rejected')),
  confirmed_at timestamptz,
  evidence_reference text check (evidence_reference is null or char_length(evidence_reference) <= 256),
  created_at timestamptz not null default now(),
  unique (request_id, user_id)
);

create table if not exists public.settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete restrict,
  status text not null default 'draft'
    check (status in ('draft', 'ready', 'submitted', 'confirmed', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.settlement_recipients (
  id uuid primary key default gen_random_uuid(),
  settlement_id uuid not null references public.settlements (id) on delete cascade,
  recipient_reference text not null check (char_length(trim(recipient_reference)) between 8 and 256),
  amount numeric(38, 18) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.idempotency_keys (
  key text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  operation text not null,
  request_hash text not null check (request_hash ~ '^[a-f0-9]{64}$'),
  status text not null default 'pending' check (status in ('pending', 'completed')),
  response_summary jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key (user_id, operation, key)
);

-- -----------------------------------------------------------------------------
-- 2. Indexes
-- -----------------------------------------------------------------------------

create index if not exists idx_groups_creator on public.groups (creator_id);
create index if not exists idx_group_members_user on public.group_members (user_id);
create index if not exists idx_invitations_group on public.invitations (group_id) where revoked_at is null;
create index if not exists idx_contribution_requests_group_status on public.contribution_requests (group_id, status);
create index if not exists idx_contribution_attestations_group on public.contribution_attestations (group_id, verification_status);
create index if not exists idx_contribution_attestations_user on public.contribution_attestations (user_id);
create index if not exists idx_settlements_group on public.settlements (group_id, status);
create index if not exists idx_settlement_recipients_settlement on public.settlement_recipients (settlement_id);
create index if not exists idx_idempotency_expires on public.idempotency_keys (expires_at);

-- -----------------------------------------------------------------------------
-- 3. Membership Helper Functions (SECURITY DEFINER to avoid RLS recursion)
-- -----------------------------------------------------------------------------

create or replace function public.is_group_member(target_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id = auth.uid()
  );
$$;

create or replace function public.is_group_admin(target_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id = auth.uid()
      and gm.role = 'admin'
  );
$$;

-- Privacy-preserving aggregate progress query: returns counts only, never amounts.
create or replace function public.get_group_contribution_summary(target_group_id uuid)
returns table (
  total_members bigint,
  verified_count bigint,
  self_attested_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*) from public.group_members gm where gm.group_id = target_group_id) as total_members,
    (select count(*) from public.contribution_attestations ca where ca.group_id = target_group_id and ca.verification_status = 'verified') as verified_count,
    (select count(*) from public.contribution_attestations ca where ca.group_id = target_group_id and ca.verification_status = 'self_attested') as self_attested_count
  where public.is_group_member(target_group_id);
$$;

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.invitations enable row level security;
alter table public.contribution_requests enable row level security;
alter table public.contribution_attestations enable row level security;
alter table public.settlements enable row level security;
alter table public.settlement_recipients enable row level security;
alter table public.idempotency_keys enable row level security;

-- Profiles: users can view profiles of co-members or themselves; edit only self.
create policy "profiles_select_self_or_comember" on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1
      from public.group_members gm1
      join public.group_members gm2 on gm1.group_id = gm2.group_id
      where gm1.user_id = auth.uid() and gm2.user_id = profiles.id
    )
  );

create policy "profiles_insert_self" on public.profiles
  for insert with check (id = auth.uid());

create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Groups: visible to members or creator; mutable by admins.
create policy "groups_select_member" on public.groups
  for select using (creator_id = auth.uid() or public.is_group_member(id));

create policy "groups_insert_authenticated" on public.groups
  for insert with check (creator_id = auth.uid());

create policy "groups_update_admin" on public.groups
  for update using (public.is_group_admin(id)) with check (public.is_group_admin(id));

-- Group members: visible to co-members; admins can manage membership.
create policy "group_members_select_member" on public.group_members
  for select using (public.is_group_member(group_id));

create policy "group_members_insert_admin_or_creator" on public.group_members
  for insert with check (
    public.is_group_admin(group_id)
    or (
      user_id = auth.uid()
      and role = 'admin'
      and exists (select 1 from public.groups g where g.id = group_id and g.creator_id = auth.uid())
    )
  );

create policy "group_members_delete_admin_or_self" on public.group_members
  for delete using (public.is_group_admin(group_id) or user_id = auth.uid());

-- Invitations: admins only (redemption goes through Edge Function with service role).
create policy "invitations_select_admin" on public.invitations
  for select using (public.is_group_admin(group_id));

create policy "invitations_insert_admin" on public.invitations
  for insert with check (public.is_group_admin(group_id) and created_by = auth.uid());

create policy "invitations_update_admin" on public.invitations
  for update using (public.is_group_admin(group_id)) with check (public.is_group_admin(group_id));

-- Contribution requests: visible to members; created/updated by admins.
create policy "contribution_requests_select_member" on public.contribution_requests
  for select using (public.is_group_member(group_id));

create policy "contribution_requests_insert_admin" on public.contribution_requests
  for insert with check (public.is_group_admin(group_id) and created_by = auth.uid());

create policy "contribution_requests_update_admin" on public.contribution_requests
  for update using (public.is_group_admin(group_id)) with check (public.is_group_admin(group_id));

-- Contribution attestations: strict privacy boundary.
-- Members see only their own attestation row (peers use get_group_contribution_summary RPC).
-- Users can only submit 'self_attested' or 'pending'; 'verified' requires server verification.
create policy "attestations_select_own_or_admin" on public.contribution_attestations
  for select using (user_id = auth.uid() or public.is_group_admin(group_id));

create policy "attestations_insert_own_self_attested" on public.contribution_attestations
  for insert with check (
    user_id = auth.uid()
    and public.is_group_member(group_id)
    and verification_status in ('pending', 'self_attested')
  );

create policy "attestations_update_own_unverified" on public.contribution_attestations
  for update using (user_id = auth.uid() and verification_status in ('pending', 'self_attested'))
  with check (user_id = auth.uid() and verification_status in ('pending', 'self_attested'));

-- Settlements: visible to group members; created/updated by admins.
create policy "settlements_select_member" on public.settlements
  for select using (public.is_group_member(group_id));

create policy "settlements_insert_admin" on public.settlements
  for insert with check (public.is_group_admin(group_id) and created_by = auth.uid());

create policy "settlements_update_admin" on public.settlements
  for update using (public.is_group_admin(group_id)) with check (public.is_group_admin(group_id));

-- Settlement recipients: visible to group members; created by group admins.
create policy "settlement_recipients_select_member" on public.settlement_recipients
  for select using (
    exists (
      select 1 from public.settlements s
      where s.id = settlement_id and public.is_group_member(s.group_id)
    )
  );

create policy "settlement_recipients_insert_admin" on public.settlement_recipients
  for insert with check (
    exists (
      select 1 from public.settlements s
      where s.id = settlement_id and public.is_group_admin(s.group_id)
    )
  );

-- Idempotency keys: strictly own rows only.
create policy "idempotency_select_own" on public.idempotency_keys
  for select using (user_id = auth.uid());

create policy "idempotency_insert_own" on public.idempotency_keys
  for insert with check (user_id = auth.uid());
