# VEIL Privacy Model

## 1. What Is Hidden vs. Visible

| Data Layer | Visibility | Mechanism |
| --- | --- | --- |
| **Shielded Transfers (Sender, Receiver, Amount)** | **Private** (sender + receiver only) | Anoma shielded pool resources encrypted with `Ciphertext` / `ResourceWithLabel` and spent via nullifiers on BNB Smart Chain. |
| **Individual Member Contribution Amounts** | **Private** from group peers | `contribution_attestations` stores only `verification_status`, `confirmed_at`, and an opaque `evidence_reference`—never an amount column. |
| **Group Aggregate Progress** | **Group Members Only** | `get_group_contribution_summary(group_id)` returns member/verified counts via `SECURITY DEFINER` + `is_group_member`. |
| **Deposits (Mint) & Withdrawals (Burn)** | **Public on BSC** | ERC-20 `Permit2` deposits and `EvmAddress` withdrawals interact with public BSC addresses and on-chain token balances. |
| **Social Graph (Group Memberships, Usernames)** | **Group Members Only** | Enforced by Supabase PostgreSQL Row Level Security (RLS). |

## 2. Attestation Verification Constraint

Because Anoma shielded transfers hide amounts and counterparties on-chain from third parties (including VEIL's Supabase backend), the backend **cannot** independently inspect a public block explorer to verify who paid whom inside the shielded pool. Therefore:
- Client assertions start as `self_attested` (never auto-promoted to `verified`).
- Full `verified` status in future milestones must rely on a verifiable mechanism (e.g., recipient confirmation of a received decrypted note matching the request, or a selective disclosure proof).
