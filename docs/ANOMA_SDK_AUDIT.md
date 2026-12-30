# Anoma SDK Compatibility & Architecture Audit

**Audit Date:** 2026-12-30  
**Audited Package:** `@anomaorg/anoma-app-sdk` `v2.0.1` (`anoma-app-sdk/`)  
**Bindings Dependency:** `@anomaorg/arm-bindings` `v2.0.0`  
**Target Product:** VEIL (Android, iOS, Next.js Web, BNB Smart Chain)

---

## Executive Summary & Classification Legend

Every finding in this document is classified strictly according to observed evidence in `anoma-app-sdk/`:

- **VERIFIED**: Directly observed in installed source files, type definitions, build manifests, or executed test runs.
- **UNVERIFIED**: Supported by architectural design or documentation, but not yet compiled/executed on a target runtime in this environment (e.g., Android/iOS native device builds, live Anoma Transfer Backend / Indexer endpoints, Next.js bundler).
- **BLOCKED**: Confirmed incompatible or missing a required runtime/capability.

### Key Architectural Takeaways

1. **`@anomaorg/anoma-app-sdk@2.0.1` is a slim domain & cryptography SDK (not an HTTP client library).**  
   Per `CHANGELOG.md` (`v1.0.0` "slim sdk role") and `src/index.ts`, the `./api`, `./lib`, `./constants`, and `./domain` subpaths (including `TransferBackendClient`, `IndexerClient`, `EnvioClient`, `FeedbackClient`, `buildAppResources`, and `allSupportedChains`) were **removed** from the SDK. Note that `README.md` and `examples/balance/src/main.ts` in the cloned SDK repository are **stale** and still reference removed pre-`1.0.0` exports. **[VERIFIED]**
2. **Expo Go is NOT supported; Expo Development Builds (CNG / `expo prebuild`) are mandatory.**  
   `@anomaorg/arm-bindings` uses `uniffi-bindgen-react-native` (`0.31.0-5`) with React Native TurboModules (`TurboModuleRegistry.getEnforcing('ArmBindings')`), C++ JSI glue (`cpp/`), an iOS `XCFramework` (`AnomaorgArmBindingsFramework.xcframework`), and Android JNI/CMake (`libarm_bindings.a` + `libanomaorg-arm-bindings.so`). Custom native code cannot execute in Expo Go. **[VERIFIED]**
3. **ZK Proof Generation happens remotely on the Anoma Transfer Backend, NOT on mobile/browser devices.**  
   Inspected Rust sources in `arm-bindings/rust/src/` expose resource creation, commitments, nullifiers, nonce derivation, Merkle `ActionTree`, `AuthoritySigningKey`/`AuthoritySignature`, and `Ciphertext`/`ResourceWithLabel` encryption/decryption. RISC0 proving and EVM Protocol Adapter submission are performed by the external Anoma Transfer Backend after receiving the SDK-built `Parameters` payload. **[VERIFIED]**
4. **Hermes requires a `crypto.getRandomValues` polyfill.**  
   Although `anoma-app-sdk@2.0.1` replaced `crypto.subtle` and `btoa`/`atob` with `@noble/ciphers`, `@noble/hashes`, and `@scure/base` (and compiles with `"lib": ["ES2022"]`), `src/primitives.ts` (`generateRandomBytes`) and `src/crypto/aes.ts` (`randomBytes`) invoke `@noble/hashes/utils`'s `randomBytes()`, which reads `globalThis.crypto.getRandomValues`. React Native Hermes apps must install `react-native-get-random-values` (or equivalent) before calling keyring or AES functions. **[VERIFIED]**

---

## 1. Package Metadata, Dependencies & Exports

Inspected from `anoma-app-sdk/package.json`: **[VERIFIED]**

- **Package Name:** `@anomaorg/anoma-app-sdk`
- **Version:** `2.0.1`
- **Module Format:** ESM (`"type": "module"`), built with `tsdown` (`platform: "neutral"`, `format: ["esm", "cjs"]`, `dts: true`, `sourcemap: true`)
- **Node Engine:** `>=22`
- **Package Manager in Upstream Repo:** `pnpm@10.30.3`
- **Entrypoints (`exports`):**
  - `.` -> `import: ./dist/index.js`, `require: ./dist/index.cjs`
  - `./primitives` -> `import: ./dist/primitives.js`, `require: ./dist/primitives.cjs`
  - `./package.json` -> `./package.json`

### Direct Dependencies (`anoma-app-sdk/package.json`) **[VERIFIED]**

| Package | Version | Purpose | Runtime |
| --- | --- | --- | --- |
| `@anomaorg/arm-bindings` | `2.0.0` | UniFFI Rust/WASM/JSI bindings to `anoma-rm-risc0` | WASM (Web/Node), Native JSI (iOS/Android) |
| `@noble/ciphers` | `1.3.0` | Pure-JS AES-GCM (`aesEncrypt` / `aesDecrypt`) | Hermes, Browser, Node |
| `@noble/hashes` | `1.8.0` | Pure-JS SHA-256, HMAC, HKDF, `randomBytes` | Hermes (needs `crypto.getRandomValues`), Browser, Node |
| `@noble/secp256k1` | `3.0.0` | Pure-JS secp256k1 key derivation & ECDSA signing | Hermes, Browser, Node |
| `@scure/base` | `1.2.6` | Pure-JS Base64 codec | Hermes, Browser, Node |
| `bs58` | `6.0.0` | Pure-JS Base58 codec for Pay Addresses | Hermes, Browser, Node |
| `crc-32` | `1.2.2` | CRC-32 checksum for Pay Addresses | Hermes, Browser, Node |

### Peer Dependencies **[VERIFIED]**

- `viem`: `^2.53.1` (installed in SDK: `2.53.1`)
- `zod`: `^4.1.13` (installed in SDK: `4.1.13`)

### TypeScript Configuration (`anoma-app-sdk/tsconfig.json`) **[VERIFIED]**

- `target`: `ES2022`
- `lib`: `["ES2022"]` (DOM lib intentionally omitted to guarantee zero accidental references to `window`, `document`, or `crypto.subtle`)
- `strict`: `true`, `noUnusedLocals`: `true`, `noUnusedParameters`: `true`, `erasableSyntaxOnly`: `true`, `verbatimModuleSyntax`: `true`, `moduleResolution`: `"bundler"`

---

## 2. Verified SDK Exports & API Inventory

All exports below were verified in `anoma-app-sdk/src/` and `anoma-app-sdk/node_modules/@anomaorg/arm-bindings/bundled/dist/index.d.ts`. **[VERIFIED]**

### 2.1 Root Entrypoint (`@anomaorg/anoma-app-sdk`)

#### Initialization & Bindings Re-exports (`src/index.ts`)
- `initSdk` (alias of `initArmBindings` from `@anomaorg/arm-bindings`)
- Re-exports all symbols from `@anomaorg/arm-bindings`:
  - Classes: `ActionTree`, `AuthoritySignature`, `AuthoritySigningKey`, `AuthorityVerifyingKey`, `Ciphertext`, `Digest`, `Keypair`, `NullifierKey`, `NullifierKeyCommitment`, `ArmNullifierKeyPair` (disambiguated alias for `arm-bindings`' `NullifierKeyPair`), `PublicKey`, `Resource`, `ResourceWithLabel`, `SecretKey`
  - Functions: `deriveNonceFromNullifiers(index, nullifiers)`, `hashBytes(bytes)`, `randomBytes()`
  - Types/Factories: `EncodedKeypair`, `EncodedNullifierKeyPair`, `EncodedResource`, `ResourceProps`, `BindingsError`, `Quantity` (`bigint`)

#### Key Management (`src/keys/`)
- `createUserKeyring(seed?)`: Derives `UserKeyring` (`authorityKeyPair`, `discoveryKeyPair`, `encryptionKeyPair`, `nullifierKeyPair`, `storageKey`) via HMAC-SHA256 using `PRFDomainMap`.
- `createUserKeyringFromIkm(ikm, salt)`: HKDF-SHA256 key derivation (`salt` domain-separates distinct apps/accounts) -> `createUserKeyring(seed)`.
- `createUserKeyringFromPasskey(credential, salt)`: Extracts `credential.getClientExtensionResults().prf?.results?.first` and calls `createUserKeyringFromIkm`.
- `extractUserPublicKeys(keyring)` / `getUserPublicKeysFromKeyring(keyring)`: Returns `UserPublicKeys` (`authorityPublicKey`, `discoveryPublicKey`, `encryptionPublicKey`, `nullifierKeyCommitment`).
- `toUserKeyringJson(keyring)` / `fromUserKeyringJson(obj)`: Lossless hex JSON serialization/deserialization (`UserKeyringJson`).
- `KeyPair`, `NullifierKeyPair`, `KeyPairSerializer`, `PRFDomainMap`.

#### Pay Addresses (`src/keys/payAddress.ts`)
- `PAY_ADDRESS_BYTE_LENGTH = 135`: `authorityPublicKey (33)` + `discoveryPublicKey (33)` + `encryptionPublicKey (33)` + `nullifierKeyCommitment (32)` + `CRC32 big-endian (4)`.
- **Encoding Note:** `src/keys/payAddress.ts` uses **`bs58.encode` / `bs58.decode` (Base58)**, NOT Base64URL (the upstream `README.md` is outdated on this point). **[VERIFIED]**
- `encodePayAddress(key: UserPublicKeys): PayAddress`
- `decodePayAddress(payAddress: PayAddress): UserPublicKeys` (validates 135-byte length and CRC-32 checksum)
- `isValidPayAddress(payAddress: string): boolean`
- `getPayAddressFromKeyring(keyring: UserKeyring): PayAddress`

#### Encrypted Storage Helpers (`src/crypto/`)
- `aesEncrypt(privateKey, plaintext)` / `aesDecrypt(privateKey, encryptedHex)`: Pure-JS HKDF-SHA256 (`salt="anomapay-salt"`, `info="anomapay-storage"`) + AES-256-GCM (`12-byte IV || ciphertext || tag`), verified compatible with legacy WebCrypto ciphertexts via `crypto-compat.test.ts`.
- `encryptJson(storageKey, value)` / `decryptJson(storageKey, encrypted, reviver)`: BigInt-safe encrypted JSON helpers.

#### Resource Management & Balance Aggregation (`src/resources/`)
- `deserializeResourcesPayload(encryptionPrivateKey, resourceResponseCollection: EncryptedResource[])`: Decrypts ciphertext blobs via `ResourceWithLabel.fromEncrypted`.
- `pickNonEphemeralResources(resources)`: Filters `!encoded.isEphemeral`.
- `attachNullifiers(resources, nullifierKey)`: Computes `resource.nullifier(nullifierKey).toHex()` for spent-check queries.
- `selectTransferResources(resources, targetAmount)` & `selectUTXOs(resources, target)`: Minimum-UTXO selection with legacy resource preference (`LEGACY_TRANSFER_LOGIC_REF`, `MAX_PREFERRED_LEGACY_RESOURCES = 10`) and remainder splitting.
- `getResourcesForToken(tokenAddress, resources)`
- `aggregateTokenBalances(resources, tokens, prices)`: Sums balances per `TokenId` (`${network}:${symbol}`) and formats amounts.
- `isLegacyResource(resource)`, `InsufficientResourcesError`.

#### Tokens (`src/tokens/`)
- `formatBalance`, `formatTokenAmount`, `roundDecimalString`, `normalizeEvmNetworkAddress`, `MAX_DECIMALS = 6`
- `tokenId`, `networkAddress`, `splitTokenId`, `findToken`, `findTokenBySymbol`, `getTokenByResource`, `getTokenByAddress`, `getTokenById`, `isAllowedToken`, `getPriorityTokenBalance`, `getFallbackBalance`, `convertAggregatedToTokenBalance`, `convertWalletBalanceToTokenBalance`, `buildBalanceIndex`, `findBalanceByToken`, `getFiatAmount`, `usdCentsToTokenQuantity`, `groupTokensByAmount`, `resourceNetworkAddresses`

#### Transfers, Deposits, Withdrawals & Generic Calls (`src/transfer/`)
- `TransferLogic.init(transferLogicVerifyingKey, wasmBytes?)`:
  - `createMintResources(props: CreateMintProps): MintResources` (deposit: ephemeral consumed resource + persistent created resource + `ActionTree`)
  - `createTransferResource(...)`: Creates persistent shielded output resource for `AnomaAddress`
  - `createBurnResource(...)`: Creates ephemeral unwrap resource for `EvmAddress`
- `TransferBuilder.init(transferLogicVerifyingKey, wasmBytes?)`:
  - `buildMintParameters(mintResources, permit2Data, evmAddress, tokenContractAddress, keyring): Parameters`
- `ParametersDraftResolver`:
  - Supports **single-recipient and multi-recipient** transfers via chained `.addReceiver(Receiver)` (mixed `AnomaAddress` and `EvmAddress` supported).
  - Groups payable amounts per token, selects UTXOs, auto-generates change `AnomaAddress` receiver back to sender, and `.build(userResources)` outputs `ResolvedParameters` (`{ intents }`).
- `PayloadBuilder`:
  - Computes consumed nullifiers, derives deterministic created nonces (`deriveNonceFromNullifiers`), attaches `TokenTransferPersistent` / `TokenTransferEphemeralWrap` / `TokenTransferEphemeralUnwrap` / `GenericCallEphemeral` witness data.
  - `.withAuthorization(authorityPrivateKey)` signs the `ActionTree` root with domain `"TokenTransferAuthorization"`.
  - `.build()` returns `Parameters` (`{ resources }`) ready for the Anoma Transfer Backend.
- `SwapResolver`: Resolves CU1 (unwrap to genericCallForwarder + fee + change) + CU2 (generic call) + CU3 (wrap bought token).
- `genericCalls.ts`: `encodeGenericCalls`, `calculateGenericCallLabelRef`, `calculateGenericCallValueRef`, `serializeGenericCalls`, `createGenericCallResource`, `appendGenericCallLeg`.
- `withdrawWrappedToken.ts`: `nativeSymbolFor(token)`, `buildUnwrapNativeCalls(...)`.
  - **BSC Caveat:** `WRAPPED_NATIVE_BY_NETWORK` only maps `ethereum`, `arbitrum`, `base`, and `monad`. `bsc` is explicitly excluded because `WETH` on `bsc` is a bridged ERC-20 without `withdraw()`, and `WBNB` is not currently listed in `WRAPPED_NATIVE_BY_NETWORK`. **[VERIFIED]**
- `transfer/services.ts`: `AUTH_SIGNATURE_DOMAIN`, `calculateLabelRef`, `calculateValueRefFromAuth`, `calculateValueRefFromUserAddress`, `authorizeActions`, `getOwnedCreatedResources`, `getConsumedResources`, `getCreatedResources`.

### 2.2 Primitives Entrypoint (`@anomaorg/anoma-app-sdk/primitives`)
- `toBase64`, `fromBase64`, `fromHex`, `toHex`, `stringToBytes`, `bigIntReplacer`, `buildBigIntReviver`, `normalizeHex`, `validHexBytes`, `validHexString`, `generateRandomBytes`, `normalizeEvmAddress`, `invariant`.

### 2.3 Missing / External Components (Not in SDK v2.0.1)
The following components are **not** exported by `@anomaorg/anoma-app-sdk@2.0.1` and must be implemented in `packages/anoma` against the AnomaPay backend/indexer REST schemas: **[VERIFIED]**
- `TransferBackendClient` (configuration, fee estimation, transaction submission, transaction status polling)
- `IndexerClient` (key registration `addKeys`, encrypted resource discovery `resources`, nullifier status `nullifyingTransactions`)
- Chain registry / BSC contract addresses (`protocolAdapterAddress`, `forwarderAddress`, `genericCallForwarderAddress`, `transferLogicVerifyingKey`, `genericCallLogicVerifyingKey`, `feePublicKeys`) — fetched dynamically at runtime from the Anoma Transfer Backend `/configuration` endpoint or injected via environment config.

---

## 3. Rust, UniFFI & Native Binding Architecture

Inspected from `anoma-app-sdk/arm-bindings/` and `anoma-app-sdk/node_modules/@anomaorg/arm-bindings/`: **[VERIFIED]**

- **Rust Crate (`arm-bindings/rust/Cargo.toml`):**
  - Rust edition `2024`, toolchain `stable` (`rust-toolchain.toml`)
  - Upstream crates: `anoma-rm-risc0` & `anoma-rm-risc0-gadgets` pinned at git tag `v2.0.0-rc.3-abi_encode`
  - `risc0-zkvm = "3.0.3"` (`features = ["std", "unstable"]`, no prover)
  - `k256 = "=0.13.3"`, `uniffi = "0.31"`
- **UniFFI Bridge (`uniffi-bindgen-react-native@0.31.0-5`, `@ubjs/core@0.31.0-5`):**
  - Extension-less `"main": "./index"` in `@anomaorg/arm-bindings/package.json` enables Metro platform resolution:
    - `index.native.js` -> `./generated/index.native` (iOS & Android TurboModule)
    - `index.web.js` -> `./generated/index.web` (Expo Web WASM)
    - `index.js` -> `./bundled/dist/index.js` (Vite, Webpack, Rollup, Node ESM/CJS)
- **Prebuilt Artifacts Shipped in `@anomaorg/arm-bindings@2.0.0` npm Package:** **[VERIFIED]**
  - **iOS:** `AnomaorgArmBindingsFramework.xcframework` (`ios-arm64` + `ios-arm64-simulator` static libs `libarm_bindings.a`), `ArmBindings.podspec`, `ios/ArmBindings.h`, `ios/ArmBindings.mm`, `cpp/` JSI sources.
  - **Android:** `android/build.gradle`, `android/CMakeLists.txt` (enforces 16KB page-size alignment `-Wl,-z,max-page-size=16384` for Android 15+ and `abiFilters "arm64-v8a"`), `android/src/main/java/net/anoma/ArmBindingsModule.kt`, `android/src/main/jniLibs/arm64-v8a/libarm_bindings.a`.
  - **Web / Node:** `generated/web/wasm-bindgen/index_bg.wasm` (536,010 bytes) + `index.js` + `bundled/dist/index.js`.

### Exact Commands to Rebuild Native Bindings from Source

Only required if modifying Rust code in `arm-bindings/rust/`. Consuming `@anomaorg/arm-bindings@2.0.0` uses the prebuilt binaries above.

Prerequisites (verified in `.github/workflows/build-arm-bindings.yml` and `.github/actions/setup-rust-toolchain/action.yml`):
- `rustup` targets: `aarch64-linux-android`, `aarch64-apple-ios`, `aarch64-apple-ios-sim`, `wasm32-unknown-unknown`
- `cargo install cargo-ndk --locked --version 4.1.2`
- Android NDK (`ANDROID_NDK_HOME` set) + Xcode & CocoaPods (macOS)
- `wasm-bindgen` CLI pinned at `=0.2.100` (per `wasm-cargo-patch.toml`)

```bash
cd anoma-app-sdk
pnpm install
# Full release build (Android, iOS, Web WASM, TS bundle)
pnpm run build:arm
# Or per-target inside arm-bindings/:
pnpm --filter @anomaorg/arm-bindings build:android
pnpm --filter @anomaorg/arm-bindings build:ios
pnpm --filter @anomaorg/arm-bindings build:web
pnpm --filter @anomaorg/arm-bindings build:ts
pnpm --filter @anomaorg/arm-bindings smoke
```

*(Note: Local machine audit found `xcodebuild` and `pod` installed, while `adb`, `wasm-bindgen`, `wasm-opt`, and Android NDK are not currently installed on the host.)* **[VERIFIED]**

---

## 4. Platform Compatibility Matrix

| Platform / Runtime | Status | Integration Requirements & Constraints |
| --- | --- | --- |
| **Node.js (>= 22) / Vitest** | **VERIFIED** | Works natively via WASM. Executed 11 test files / 93 tests in `anoma-app-sdk` with 0 errors. Requires `fetch` shim for `file://` URLs (`src/tests/setup.ts`) because Node's `fetch` rejects `file:` protocol when loading `index_bg.wasm`. |
| **Expo Go (iOS & Android)** | **BLOCKED** | Cannot run `@anomaorg/arm-bindings` because `index.native.js` invokes `TurboModuleRegistry.getEnforcing('ArmBindings')` backed by custom C++/Rust/XCFramework/JNI native code. |
| **Expo Dev Build — iOS** | **UNVERIFIED** | Prebuilt `AnomaorgArmBindingsFramework.xcframework` (`ios-arm64`, `ios-arm64-simulator`) and `ArmBindings.podspec` are included in `@anomaorg/arm-bindings@2.0.0`. Requires React Native New Architecture (`>= 0.79`), `expo prebuild` + `pod install`, `react-native-get-random-values`, and a real Xcode build to verify. |
| **Expo Dev Build — Android** | **UNVERIFIED** | Prebuilt `arm64-v8a/libarm_bindings.a`, `CMakeLists.txt`, and Kotlin TurboModule `ArmBindingsModule.kt` are included. **Limitation:** only `arm64-v8a` is packaged (`build.gradle` `abiFilters "arm64-v8a"`), so 32-bit `armeabi-v7a` and x86_64 Android emulators without ARM translation are unsupported unless rebuilt from Rust. Requires Android NDK + Gradle build to verify. |
| **React Native Hermes** | **UNVERIFIED** | Pure-JS `@noble/*` crypto and `"lib": ["ES2022"]` avoid `crypto.subtle` and `btoa`/`atob`. **Requirement:** `react-native-get-random-values` must be imported at app entry so `@noble/hashes/utils` `randomBytes` works. Metro requires `assetExts.push("wasm")` for Expo web parity and monorepo `watchFolders`. |
| **Next.js (Browser / App Router)** | **UNVERIFIED** | `@anomaorg/arm-bindings/index.js` resolves `index_bg.wasm` via `new URL("../../generated/web/wasm-bindgen/index_bg.wasm", import.meta.url)`. Requires Next.js webpack `experiments: { asyncWebAssembly: true }` (or asset copying), **strictly client-side initialization** (`"use client"` + `useEffect` / lazy import), and avoiding SSR execution of `initSdk()` unless Node `file:` `fetch` is shimmed. |

---

## 5. Known Limitations, Integration Risks & Recommended Strategy

### Verified Risks & Limitations
1. **Android ABI Restriction (`arm64-v8a` only):** `arm-bindings/android/build.gradle` hardcodes `ndk { abiFilters "arm64-v8a" }`. Real modern Android devices are `arm64-v8a`, while Intel x86_64 emulators will fail to load `libanomaorg-arm-bindings.so`.
2. **Removed HTTP Clients in SDK v2.0.1:** VEIL must implement typed HTTP clients for the Anoma Transfer Backend and Indexer in `packages/anoma` (with Zod validation of wire payloads).
3. **Unverified Live Endpoints & BSC Contract Parameters:** Exact live Anoma Transfer Backend URL, Indexer URL, BSC Protocol Adapter address, Forwarder address, and `transferLogicVerifyingKey` are runtime/environment configuration values and must not be hardcoded or guessed.
4. **Native-Wrap on BSC:** `withdrawWrappedToken.ts` does not treat `WETH` on `bsc` as native-unwrappable and does not yet include `WBNB` in `WRAPPED_NATIVE_BY_NETWORK`. Direct ERC-20 withdrawal (`EvmAddress` receiver) works for ERC-20 tokens on BSC; native BNB unwrap would require upstream support or explicit `WBNB.withdraw` generic calls if supported by the BSC GenericCallForwarder.
5. **Pre-built SDK Distribution:** In the cloned `anoma-app-sdk/` directory, `dist/` is not pre-built (`package.json` `exports` point to `./dist/*`). Our workspace can either build `anoma-app-sdk`'s gitignored `dist/` via `tsdown` or consume `@anomaorg/anoma-app-sdk` `2.0.1` cleanly without modifying tracked SDK files.

### Recommended Integration Strategy for VEIL
1. **Isolate all Anoma calls behind `packages/anoma`:** Expose clean platform-agnostic interfaces (`AnomaAdapter`, keyring lifecycle, Pay Address, balance discovery, single/multi-recipient shielded transfers, deposit/withdrawal, and backend/indexer transport interfaces).
2. **Platform-specific `initSdk` & secure storage:**
   - Mobile (`apps/mobile`): Import `react-native-get-random-values` first, use Expo Development Builds (`expo prebuild`), store keyring material exclusively in `expo-secure-store` (Keychain/Keystore), never `AsyncStorage`.
   - Web (`apps/web`): Load `@anomaorg/anoma-app-sdk` strictly in client components (`typeof window !== "undefined"`), configure Next.js webpack for `.wasm` assets, and use web-safe invitation/lightweight flows without persisting raw private keys in `localStorage`.
3. **Backend/Indexer Transport Separation:** Implement Zod-validated `TransferBackendTransport` and `IndexerTransport` adapters in `packages/anoma` configured via validated environment variables, keeping proving/submission strictly external to VEIL's Supabase backend.
