# VEIL

**Private money. Shared experiences.**

VEIL is a privacy-first social payments application powered by **AnomaPay** and the **Anoma Protocol**, enabling private group contributions, bill splitting, WhatsApp invitations, and multi-recipient shielded settlements on **BNB Smart Chain**.

## Repository Layout

- [`apps/mobile`](file:///Users/admin/Documents/VEIL/apps/mobile) — Expo Router + React Native app (requires Expo Development Builds / New Architecture)
- [`apps/web`](file:///Users/admin/Documents/VEIL/apps/web) — Next.js web portal for WhatsApp invite links & lightweight participation
- [`packages/anoma`](file:///Users/admin/Documents/VEIL/packages/anoma) — Isolated adapter wrapping `@anomaorg/anoma-app-sdk@2.0.1`
- [`packages/shared`](file:///Users/admin/Documents/VEIL/packages/shared) — Zod schemas, env validation, structured redacted logger, error types, WhatsApp deep links
- [`packages/ui`](file:///Users/admin/Documents/VEIL/packages/ui) — Shared fintech design tokens
- [`backend`](file:///Users/admin/Documents/VEIL/backend) — Supabase PostgreSQL migrations (RLS), Edge Functions, auth/rate-limit/idempotency services
- [`anoma-app-sdk`](file:///Users/admin/Documents/VEIL/anoma-app-sdk) — Cloned official Anoma App SDK (`v2.0.1`) reference & dependency
- [`docs/ANOMA_SDK_AUDIT.md`](file:///Users/admin/Documents/VEIL/docs/ANOMA_SDK_AUDIT.md) — Complete SDK & platform compatibility audit
- [`docs/security/THREAT_MODEL.md`](file:///Users/admin/Documents/VEIL/docs/security/THREAT_MODEL.md) — Security threat model

## Prerequisites

- Node.js `>= 22`
- pnpm `>= 10`
- For mobile native builds: Xcode + CocoaPods (iOS) and Android Studio / NDK (Android `arm64-v8a`). **Expo Go is not supported** due to `@anomaorg/arm-bindings` native JSI/TurboModules.

## Setup

```bash
cp .env.example .env
# Build the local Anoma SDK dist outputs (gitignored inside anoma-app-sdk/)
cd anoma-app-sdk && ./node_modules/.bin/tsdown && cd ..
pnpm install
pnpm verify:env
```

## Scripts

```bash
pnpm typecheck          # Strict TypeScript checks across workspace
pnpm lint               # ESLint checks
pnpm test               # Unit tests across packages & backend
pnpm test:feasibility   # Anoma SDK real WASM feasibility suite
pnpm dev:web            # Start Next.js web portal
pnpm dev:mobile         # Start Expo dev client bundler
```
