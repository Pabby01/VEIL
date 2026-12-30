# VEIL Implementation Roadmap

## Phase 0 — Foundation (Completed in This Setup)
- [x] Complete `@anomaorg/anoma-app-sdk@2.0.1` & `@anomaorg/arm-bindings@2.0.0` audit (`docs/ANOMA_SDK_AUDIT.md`)
- [x] pnpm monorepo scaffolding (`apps/mobile`, `apps/web`, `packages/anoma`, `packages/shared`, `packages/ui`, `backend`)
- [x] `@veil/anoma` adapter with real SDK calls for keys, Pay Addresses, resources, transfers, deposits, withdrawals, BSC config
- [x] Security threat model, Zod env validation, redacted logger, idempotency, rate limiting
- [x] Supabase PostgreSQL migration + RLS + `redeem-invite` Edge Function
- [x] WhatsApp deep-link sharing & validation foundation
- [x] Mobile fintech UI foundation (Expo Router, theme, auth/onboarding/home placeholders) & Next.js invite preview
- [x] SDK feasibility test suite (`packages/anoma/tests/feasibility/`)

## Phase 1 — Live Native & Backend Integration (Immediate Next)
1. Configure live `ANOMA_TRANSFER_BACKEND_URL`, `ANOMA_INDEXER_URL`, and `SUPABASE_*` values in `.env`.
2. Implement HTTP `TransferBackendTransport` and `IndexerTransport` in `packages/anoma` against live AnomaPay endpoints.
3. Run `npx expo prebuild` and verify real Android (`arm64-v8a` device) and iOS (`arm64` simulator/device) TurboModule builds with `@anomaorg/arm-bindings`.
4. Wire Supabase Auth + `expo-secure-store` biometric keyring unlock in `apps/mobile`.

## Phase 2 — End-to-End Private Group Payment on BSC Testnet
1. Group creation, WhatsApp invitation sharing, and `redeem-invite` flow.
2. BSC Testnet deposit (Permit2 + Mint) -> shielded group contribution -> recipient verification attestation.
3. Multi-recipient settlement execution (`prepareMultiRecipientTransfer`) from group treasurer/pool.

## Phase 3 — WhatsApp Cloud API & E2E Hardening
1. Meta WhatsApp Cloud API opt-in & approved reminder templates.
2. Maestro mobile E2E flows and security audit verification.
