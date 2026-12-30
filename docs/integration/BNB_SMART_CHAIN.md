# BNB Smart Chain (BSC) Integration Notes

## 1. Audited SDK & Live Infrastructure Status

| Target | Status | Findings |
| --- | --- | --- |
| **BSC Mainnet (`chainId: 56`)** | **VERIFIED (Read-Only Live Config)** | Live `https://pay.v2.prod.heliax.app/configuration/all` returns `chain: "bsc"`, `chainId: 56`, `caip2ChainId: "eip155:56"`, `enabled: true`, `testnet: false`, `protocolAdapterAddress`, `forwarderAddress`, `genericCallForwarderAddress`, `transferLogicVerifyingKey`, `genericCallLogicVerifyingKey`, `fee*Pk` keys, and token list (`USDC`, `ETH`, `USDT`, `XAN`, etc.). Live `https://galileo.v2.prod.heliax.app/health` reports `indexed_chains` containing `chain_id: 56`. |
| **BSC Testnet (`chainId: 97`)** | **BLOCKED (No Public Testnet Backend)** | `pay.v2.prod.heliax.app/configuration/all` and `galileo.v2.prod.heliax.app/health` do **not** expose `chainId: 97`. Local SDK payload construction (`createDepositDraft`, `prepareShieldedTransfer`, `prepareMultiRecipientTransfer`, `prepareWithdrawal`) and local HTTP integration tests pass for `chainId: 97`, but live BSC Testnet proving/submission requires a dedicated testnet Anoma backend & deployed contracts. |
| **ERC-20 Deposit & Withdrawal** | **VERIFIED (SDK Payload Construction)** | `Permit2` singleton (`0x000000000022D473030F116dDEE9F6B43aC78BA3`), `createDepositDraft`/`finalizeDepositParameters`, and `prepareWithdrawal` (burn to `EvmAddress`) construct valid payloads for BSC ERC-20 tokens. Live on-chain execution is **UNVERIFIED**. |
| **Native BNB Unwrap** | **BLOCKED / UNSUPPORTED IN SDK** | `withdrawWrappedToken.ts` excludes `bsc` from `WRAPPED_NATIVE_BY_NETWORK` (`WETH` on BSC is a bridged ERC-20 without `withdraw()`, and `WBNB` is not mapped). `prepareWithdrawal` reports `supportsNativeUnwrap: false` on BSC. |

## 2. Dynamic Configuration & Environment Rules

- Never hardcode BSC Testnet contract addresses or verifying keys in source code.
- `AnomaConfigurationService` resolves chain configs dynamically from `ANOMA_TRANSFER_BACKEND_URL/configuration/all`.
- When pointing at a custom BSC Testnet deployment, configure `ANOMA_TRANSFER_BACKEND_URL`, `ANOMA_INDEXER_URL`, `BSC_CHAIN_ID=97`, and `BSC_RPC_URL` in `.env`.
