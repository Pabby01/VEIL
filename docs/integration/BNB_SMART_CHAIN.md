# BNB Smart Chain (BSC) Integration Notes

## 1. Audited SDK Findings
- `@anomaorg/anoma-app-sdk@2.0.1` models chains dynamically via `SupportedChainConfig` (`src/types.ts`).
- `viem/chains` provides canonical chain definitions for BSC Mainnet (`chainId: 56`) and BSC Testnet (`chainId: 97`).
- In `anoma-app-sdk/src/transfer/withdrawWrappedToken.ts`, `bsc` is explicitly excluded from `WRAPPED_NATIVE_BY_NETWORK` because `WETH` on BSC is a bridged ERC-20 without `withdraw()`, and `WBNB` is not listed. Consequently:
  - **ERC-20 shielded deposits, transfers, multi-recipient settlements, and ERC-20 withdrawals** are supported by the SDK design.
  - **Native BNB unwrapping** via `nativeSymbolFor` is currently `undefined` for `bsc`.

## 2. Dynamic Configuration Requirement
Exact live BSC contract addresses (`protocolAdapterAddress`, `forwarderAddress`, `genericCallForwarderAddress`), `transferLogicVerifyingKey`, `genericCallLogicVerifyingKey`, and `feePublicKeys` must be loaded from the Anoma Transfer Backend `/configuration` endpoint or explicitly supplied via validated environment variables—never fabricated in source code.
