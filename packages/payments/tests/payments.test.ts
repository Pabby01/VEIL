import { describe, expect, it } from "vitest";
import {
  AnomaPaymentGateway,
  LocalDevPaymentGateway,
  executePreparedPayment,
  preparePaymentWithFee,
} from "../src/index";

describe("@veil/payments", () => {
  it("LocalDevPaymentGateway never reports confirmed or fake on-chain hashes", async () => {
    const gateway = new LocalDevPaymentGateway();
    const status = await gateway.getNetworkStatus("bsc-testnet");
    expect(status.operational).toBe(false);
    expect(status.mode).toBe("local_dev_simulation");

    const { preparation, fee } = await preparePaymentWithFee(gateway, {
      network: "bsc-testnet",
      tokenSymbol: "USDC",
      recipients: [
        {
          payAddress: "1234567890abcdef1234567890abcdef",
          amountDecimal: "42.50",
          label: "Liam",
        },
      ],
      idempotencyKey: "idem-test-local-001",
    });

    expect(preparation.isAuthoritativeOnChain).toBe(false);
    expect(fee.isAuthoritative).toBe(false);

    const submitted = await executePreparedPayment(gateway, preparation);
    expect(submitted.status).toBe("local_simulated");
    expect(submitted.isAuthoritativeOnChain).toBe(false);

    const replay = await executePreparedPayment(gateway, preparation);
    expect(replay.requestId).toBe(submitted.requestId);

    const polled = await gateway.getPaymentStatus(submitted.requestId);
    expect(polled.status).toBe("local_simulated");
    expect(polled.onChainTxHash).toBeUndefined();
    expect(polled.status).not.toBe("confirmed");
  });

  it("rejects idempotency reuse with different payment parameters", async () => {
    const gateway = new LocalDevPaymentGateway();
    const first = await gateway.preparePayment({
      network: "bsc-testnet",
      tokenSymbol: "USDC",
      recipients: [{ payAddress: "1234567890abcdef1234567890abcdef", amountDecimal: "10" }],
      idempotencyKey: "idem-conflict-001",
    });
    await gateway.submitPayment(first);

    const second = await gateway.preparePayment({
      network: "bsc-testnet",
      tokenSymbol: "USDC",
      recipients: [{ payAddress: "1234567890abcdef1234567890abcdef", amountDecimal: "25" }],
      idempotencyKey: "idem-conflict-001",
    });
    await expect(gateway.submitPayment(second)).rejects.toThrow(/different payment payload/);
  });

  it("AnomaPaymentGateway locks BSC Mainnet unless explicitly allowed", async () => {
    const gateway = new AnomaPaymentGateway({
      backendBaseUrl: "https://example.invalid",
      indexerBaseUrl: "https://example.invalid",
      getActiveKeyring: async () => null,
      allowMainnetExecution: false,
    });
    const status = await gateway.getNetworkStatus("bsc");
    expect(status.operational).toBe(false);
  });
});
