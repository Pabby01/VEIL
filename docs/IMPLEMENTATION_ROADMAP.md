# VEIL Implementation Roadmap

## Phase 0 & 1 — Foundation (Completed)
- [x] Complete `@anomaorg/anoma-app-sdk@2.0.1` & `@anomaorg/arm-bindings@2.0.0` audit (`docs/ANOMA_SDK_AUDIT.md`)
- [x] pnpm monorepo scaffolding (`apps/mobile`, `apps/web`, `packages/anoma`, `packages/shared`, `packages/ui`, `backend`)
- [x] Security threat model, Zod env validation, redacted logger, idempotency, rate limiting
- [x] Supabase PostgreSQL migration + RLS + `redeem-invite` Edge Function
- [x] WhatsApp deep-link sharing & validation foundation + Next.js invite portal

## Phase 2 — Native Runtime Verification & Anoma Infrastructure Integration (Current Status)
- [x] **iOS Native Build & Simulator Runtime:** `expo prebuild --platform ios` + CocoaPods (`ArmBindings 2.0.0` + `uniffi-bindgen-react-native 0.31.0-5`), `xcodebuild` Debug & Release (`arm64` simulator), launched `VEIL.app` on iPhone 18 Pro Simulator (`iOS 27.3`) with `verifyArmBindingsHealth()` succeeding on Hermes (**VERIFIED**).
- [x] **Expo Config Plugin (`withVeilNativeFixes`):** Automates `arm64-v8a` Android ABI filter, iOS `x86_64` simulator exclusion, and iOS 27 `UIScene` lifecycle (**VERIFIED**).
- [x] **Metro Bundling (iOS & Android):** Exported Hermes `.hbc` bundles for both iOS (2,724 modules) and Android (2,860 modules), and verified Android `ArmBindingsPackage` autolinking (**VERIFIED**).
- [x] **Anoma v2 HTTP Infrastructure:** Implemented `AnomaHttpClient`, `HttpTransferBackendClient`, `HttpIndexerClient`, `AnomaConfigurationService`, `FeeEstimationService`, `TransferSubmissionService`, `TransactionStatusService`, and `ResourceDiscoveryService` (**VERIFIED** locally + read-only live checks against `pay.v2.prod.heliax.app` and `galileo.v2.prod.heliax.app`).
- [ ] **Android Gradle/NDK Build & Physical Device Verification:** **BLOCKED** (host lacks JDK, Android SDK, and Android NDK).
- [ ] **Interactive SecureStore / Biometric Persistence Smoke Test:** **UNVERIFIED** on physical device / Maestro E2E.
- [ ] **Live BSC Testnet (`97`) E2E Payment:** **BLOCKED** (`pay.v2.prod.heliax.app` serves mainnet chains only; requires BSC Testnet Anoma backend URL + funded testnet wallet).

## Phase 3 — Live End-to-End Payment & Group Workflows (Next)
1. Provision Android SDK/NDK (`arm64-v8a`) and run `expo run:android` + physical iOS/Android `SecureStore` biometric tests.
2. Obtain/deploy AnomaPay backend & Galileo indexer endpoints supporting BSC Testnet (`97`) (or execute funded canary test on BSC `56` with explicit approval).
3. Wire Supabase Auth + live group creation, WhatsApp invite redemption, and recipient-side attestation verification.
4. Add Maestro mobile E2E suite and WhatsApp Cloud API Phase 2 integration.
