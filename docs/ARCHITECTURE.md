# VEIL System Architecture

**Tagline:** *Private money. Shared experiences.*

## 1. Architectural Principles

1. **Non-Custodial Client Keys:** Anoma `UserKeyring` material (`authorityKeyPair`, `discoveryKeyPair`, `encryptionKeyPair`, `nullifierKeyPair`, `storageKey`) is generated and stored exclusively on the user's device (`expo-secure-store` on iOS/Android; ephemeral memory / passkey PRF on web). Supabase never receives private keys, seeds, or raw ciphertexts.
2. **Adapter Isolation (`packages/anoma`):** All interactions with `@anomaorg/anoma-app-sdk@2.0.1`, `@anomaorg/arm-bindings@2.0.0`, and AnomaPay v2 / Galileo v2 HTTP services are encapsulated inside `@veil/anoma`. Mobile and web apps never import low-level UniFFI/WASM classes or raw HTTP endpoints directly.
3. **External Proving & Indexing:** RISC0 ZK proof generation and Protocol Adapter submission occur on the external Anoma Transfer Backend (`api_version: "v2"`), while encrypted resource scanning uses the Galileo v2 Indexer. VEIL's Supabase backend coordinates social state only.
4. **Privacy-Preserving Social Coordination:** PostgreSQL tables track group memberships, hashed invitations, contribution targets, and opaque verification statuses (`contribution_attestations`) without exposing per-member amounts to group peers.

## 2. `@veil/anoma` Infrastructure Modules (Phase 2)

- `src/transport/httpClient.ts`: Hardened `AnomaHttpClient` with `AbortController` timeouts, `x-request-id` correlation IDs, Zod schema validation, `/tags/[REDACTED_KEY]` log sanitization, and GET-only retry policy.
- `src/transport/anomaSchemas.ts`: Zod wire schemas validated against live `pay.v2.prod.heliax.app` and `galileo.v2.prod.heliax.app` responses, plus `serializeParametersForBackend` (v2 `{ resources }` with snake_case `EncodedResource`).
- `src/transport/TransferBackendClient.ts` & `src/transport/IndexerClient.ts`: Concrete v2 HTTP transports.
- `src/services/`: `AnomaConfigurationService`, `FeeEstimationService`, `TransferSubmissionService` (SHA-256 fingerprint idempotency guard + lifecycle transitions), `TransactionStatusService`, `ResourceDiscoveryService` (401/404 auto key registration + nullifier spend filtering).

## 3. Mobile Native Integration (`apps/mobile`)

- Expo SDK `57.0.11`, React Native `0.86.2`, New Architecture (`newArchEnabled: true`), Hermes JS engine.
- `apps/mobile/plugins/withVeilNativeFixes.js` enforces `reactNativeArchitectures=arm64-v8a`, `EXCLUDED_ARCHS[sdk=iphonesimulator*] = x86_64`, and iOS 27 `UIScene` lifecycle (`UIApplicationSceneManifest` + `SceneDelegate`).

## 4. Data & Trust Flow

```
[Mobile / Web Client]
  |-- 1. Local Keyring (expo-secure-store / in-memory)
  |-- 2. @veil/anoma -> @anomaorg/anoma-app-sdk -> @anomaorg/arm-bindings (JSI / WASM)
  |-- 3. HttpTransferBackendClient --> [AnomaPay v2 Backend (RISC0 Prover)] --> [BSC PA]
  |-- 4. HttpIndexerClient         <-- [Galileo v2 Indexer]
  '-- 5. Social State & Attestations <--> [Supabase Auth + Postgres RLS + Edge Functions]
```
