-- =============================================================================
-- VEIL Phase 3 Migration: User-Scoped Transaction References
-- Strictly owned by user_id (auth.uid()). Never stores private keys, seeds,
-- nullifier keys, or raw Anoma resource ciphertexts.
-- =============================================================================

create table if not exists public.transaction_references (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  group_id uuid references public.groups (id) on delete set null,
  request_id text not null check (char_length(trim(request_id)) between 4 and 128),
  network text not null check (network in ('bsc', 'bsc-testnet')),
  token_symbol text not null check (token_symbol ~ '^[A-Z0-9]{2,12}$'),
  direction text not null check (direction in ('sent', 'received', 'deposit', 'withdrawal')),
  title text not null check (char_length(trim(title)) between 1 and 120),
  status text not null check (
    status in (
      'prepared',
      'submitting',
      'pending_proof',
      'submitted',
      'confirmed',
      'failed',
      'local_simulated'
    )
  ),
  is_authoritative boolean not null default false,
  on_chain_tx_hash text check (
    on_chain_tx_hash is null or on_chain_tx_hash ~ '^0x[0-9a-fA-F]{64}$'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, request_id)
);

create index if not exists idx_tx_refs_user_created
  on public.transaction_references (user_id, created_at desc);

create index if not exists idx_tx_refs_group
  on public.transaction_references (group_id)
  where group_id is not null;

alter table public.transaction_references enable row level security;

create policy "tx_refs_select_own" on public.transaction_references
  for select using (user_id = auth.uid());

create policy "tx_refs_insert_own" on public.transaction_references
  for insert with check (user_id = auth.uid());

create policy "tx_refs_update_own" on public.transaction_references
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
