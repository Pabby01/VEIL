# VEIL System Architecture

**Tagline:** *Private money. Shared experiences.*

## 1. Architectural Principles

1. **Non-Custodial Client Keys:** Anoma `UserKeyring` material (`authorityKeyPair`, `discoveryKeyPair`, `encryptionKeyPair`, `nullifierKeyPair`, `storageKey`) is generated and stored exclusively on the user's device (`expo-secure-store` on iOS/Android; ephemeral memory / passkey PRF on web). Supabase never receives private keys, seeds, or raw ciphertexts.
2. **Adapter Isolation (`packages/anoma`):** All interactions with `@anomaorg/anoma-app-sdk@2.0.1` and `@anomaorg/arm-bindings@2.0.0` are encapsulated inside `@veil/anoma`. Mobile and web apps never import low-level UniFFI/WASM classes directly.
3. **External Proving & Indexing:** Per the Anoma SDK Audit (`docs/ANOMA_SDK_AUDIT.md`), RISC0 ZK proof generation and Protocol Adapter submission occur on the external Anoma Transfer Backend, while encrypted resource scanning uses the Anoma Indexer. VEIL's Supabase backend coordinates social state only.
4. **Privacy-Preserving Social Coordination:** PostgreSQL tables track group memberships, hashed invitations, contribution targets, and opaque verification statuses (`contribution_attestations`) without exposing per-member amounts to group peers.

## 2. Monorepo Topology

```
VEIL/
├── anoma-app-sdk/      # Cloned official Anoma SDK v2.0.1 (reference & dependency)
├── apps/
│   ├── mobile/         # Expo Router + React Native (Dev Build / New Arch required)
│   └── web/            # Next.js App Router (invite landing & lightweight participation)
├── packages/
│   ├── anoma/          # Anoma SDK adapter (keys, addresses, resources, transfers, BSC)
│   ├── shared/         # Zod schemas, env validation, errors, redacted logger, WhatsApp deep links
│   ├── ui/             # Shared fintech design tokens
│   └── config/         # Shared tsconfig presets
└── backend/
    ├── supabase/       # PostgreSQL migrations, RLS policies, Edge Functions
    └── src/            # Auth, rate limiting, idempotency, group services
```

## 3. Data & Trust Flow

```
[Mobile / Web Client]
  |-- 1. Local Keyring (expo-secure-store / in-memory)
  |-- 2. @veil/anoma -> @anomaorg/anoma-app-sdk -> @anomaorg/arm-bindings (JSI / WASM)
  |-- 3. Shielded Tx Parameters --> [Anoma Transfer Backend (RISC0 Prover)] --> [BNB Smart Chain PA]
  |-- 4. Resource Discovery     <-- [Anoma Indexer]
  '-- 5. Social State & Attestations <--> [Supabase Auth + Postgres RLS + Edge Functions]
```
