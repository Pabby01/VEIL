import {
  AnomaConfigurationService,
  FeeEstimationService,
  HttpIndexerClient,
  HttpTransferBackendClient,
  ResourceDiscoveryService,
  TransactionStatusService,
  TransferSubmissionService,
  prepareMultiRecipientTransfer,
  type Parameters as AnomaParameters,
  type SupportedChainConfig,
  type UserKeyring,
} from "@veil/anoma";
import { AnomaSdkError, ValidationError, sha256Hex } from "@veil/shared";
import {
  preparePaymentInputSchema,
  type FeeEstimate,
  type NetworkOperationalStatus,
  type PaymentGateway,
  type PaymentHistoryEntry,
  type PaymentPreparation,
  type PaymentStatusRecord,
  type PaymentStatusValue,
  type PaymentSubmissionResult,
  type PreparePaymentInput,
} from "./types";

export interface AnomaPaymentGatewayOptions {
  backendBaseUrl: string;
  indexerBaseUrl: string;
  getActiveKeyring: () => Promise<UserKeyring | null>;
  /** Explicit safety guard: mainnet submissions remain disabled unless intentionally unlocked. */
  allowMainnetExecution?: boolean;
}

function parseDecimalToBaseUnits(amount: string, decimals: number): bigint {
  const [wholePart = "0", fracPart = ""] = amount.split(".");
  const paddedFrac = fracPart.padEnd(decimals, "0").slice(0, decimals);
  return BigInt(wholePart) * 10n ** BigInt(decimals) + BigInt(paddedFrac || "0");
}

function formatBaseUnits(amount: bigint, decimals: number): string {
  const divisor = 10n ** BigInt(decimals);
  const whole = amount / divisor;
  const frac = (amount % divisor).toString().padStart(decimals, "0").slice(0, 4).replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole.toString();
}

function mapAnomaStatus(state: string): PaymentStatusValue {
  switch (state) {
    case "New":
      return "submitting";
    case "Proving":
    case "Proven":
      return "pending_proof";
    case "Submitted":
      // Anoma backend returns Submitted when broadcast; confirmation requires receipt verification.
      return "submitted";
    case "Failed":
    case "Unprocessable":
      return "failed";
    default:
      return "pending_proof";
  }
}

/**
 * Real Anoma payment gateway adapter backed by `@veil/anoma`.
 * Enforces explicit BSC Testnet availability checks and never fabricates confirmations.
 */
export class AnomaPaymentGateway implements PaymentGateway {
  readonly mode = "anoma_live" as const;

  private readonly backendClient: HttpTransferBackendClient;
  private readonly configService: AnomaConfigurationService;
  private readonly feeService: FeeEstimationService;
  private readonly submissionService: TransferSubmissionService;
  private readonly statusService: TransactionStatusService;
  private readonly discoveryService: ResourceDiscoveryService;
  private readonly getActiveKeyring: () => Promise<UserKeyring | null>;
  private readonly allowMainnetExecution: boolean;
  private readonly history: PaymentHistoryEntry[] = [];

  constructor(options: AnomaPaymentGatewayOptions) {
    this.backendClient = new HttpTransferBackendClient({ baseUrl: options.backendBaseUrl });
    const indexerClient = new HttpIndexerClient({ baseUrl: options.indexerBaseUrl });
    this.configService = new AnomaConfigurationService(this.backendClient);
    this.feeService = new FeeEstimationService(this.backendClient);
    this.submissionService = new TransferSubmissionService(this.backendClient);
    this.statusService = new TransactionStatusService(this.backendClient);
    this.discoveryService = new ResourceDiscoveryService(indexerClient);
    this.getActiveKeyring = options.getActiveKeyring;
    this.allowMainnetExecution = options.allowMainnetExecution ?? false;
  }

  async getNetworkStatus(network: "bsc" | "bsc-testnet"): Promise<NetworkOperationalStatus> {
    const chainId = network === "bsc" ? 56 : 97;
    try {
      const chain = await this.configService.getChainById(chainId);
      if (network === "bsc" && !this.allowMainnetExecution) {
        return {
          network,
          chainId,
          operational: false,
          mode: this.mode,
          reason: "BSC Mainnet execution is locked by safety policy during development.",
        };
      }
      return {
        network,
        chainId,
        operational: chain.enabled,
        mode: this.mode,
        reason: chain.enabled
          ? "Configured on Anoma Transfer Backend."
          : "Chain is currently disabled on Anoma Transfer Backend.",
      };
    } catch (error) {
      return {
        network,
        chainId,
        operational: false,
        mode: this.mode,
        reason:
          error instanceof Error
            ? error.message
            : "Network unavailable on configured Anoma Transfer Backend.",
      };
    }
  }

  async getShieldedBalance(network: "bsc" | "bsc-testnet", tokenSymbol: string) {
    const keyring = await this.getActiveKeyring();
    if (!keyring) {
      return { amountDecimal: "0.00", tokenSymbol, isAuthoritative: false };
    }
    const chainId = network === "bsc" ? 56 : 97;
    const chain = await this.configService.getChainById(chainId);
    const discovery = await this.discoveryService.discoverBalances({
      keyring,
      chains: [chain],
    });
    const key = `${chain.network}:${tokenSymbol.toLowerCase()}` as `${string}:${string}`;
    const bal = discovery.balancesPerToken[key];
    return {
      amountDecimal: bal ? bal.formatted : "0.00",
      tokenSymbol,
      isAuthoritative: true,
    };
  }

  async preparePayment(rawInput: PreparePaymentInput): Promise<PaymentPreparation> {
    const parsed = preparePaymentInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ValidationError("Invalid payment preparation input", {
        issues: parsed.error.issues,
      });
    }
    const input = parsed.data;
    const status = await this.getNetworkStatus(input.network);
    if (!status.operational) {
      throw new AnomaSdkError(status.reason);
    }

    const keyring = await this.getActiveKeyring();
    if (!keyring) {
      throw new AnomaSdkError("Wallet keyring is locked or not initialized on this device.");
    }

    const chain: SupportedChainConfig = await this.configService.getChainById(status.chainId);
    const token = chain.tokens.find(
      (t) => t.symbol.toUpperCase() === input.tokenSymbol.toUpperCase()
    );
    if (!token) {
      throw new ValidationError(`Token ${input.tokenSymbol} is not supported on ${input.network}`);
    }

    const discovered = await this.discoveryService.discoverBalances({
      keyring,
      chains: [chain],
    });

    const prepared = await prepareMultiRecipientTransfer({
      keyring,
      chain,
      userResources: discovered.unspentResources,
      recipients: input.recipients.map((r) => ({
        payAddress: r.payAddress,
        quantity: parseDecimalToBaseUnits(r.amountDecimal, token.decimals),
        token,
      })),
    });

    const totalUnits = input.recipients.reduce(
      (acc, r) => acc + parseDecimalToBaseUnits(r.amountDecimal, token.decimals),
      0n
    );

    return {
      preparationId: sha256Hex(`${input.idempotencyKey}:${Date.now()}`),
      idempotencyKey: input.idempotencyKey,
      network: input.network,
      tokenSymbol: token.symbol,
      totalAmountDecimal: formatBaseUnits(totalUnits, token.decimals),
      recipientCount: prepared.recipientCount,
      consumedResourceCount: prepared.consumedResourceCount,
      createdResourceCount: prepared.createdResourceCount,
      mode: this.mode,
      isAuthoritativeOnChain: true,
      payloadFingerprint: this.submissionService.computeParametersFingerprint(
        chain.network,
        prepared.parameters
      ),
      preparedAt: new Date().toISOString(),
      opaquePayload: { chainNetwork: chain.network, parameters: prepared.parameters, tokenAddress: token.address },
    };
  }

  async estimateFee(preparation: PaymentPreparation): Promise<FeeEstimate> {
    const payload = preparation.opaquePayload as {
      chainNetwork: string;
      parameters: AnomaParameters;
      tokenAddress: string;
    };
    const estimate = await this.feeService.estimateTransferFee({
      network: payload.chainNetwork,
      feeTokenSymbolOrAddress: payload.tokenAddress,
      transaction: payload.parameters,
    });
    const base = BigInt(estimate.baseFee || "0");
    const pct = BigInt(estimate.percentageFee || "0");
    return {
      tokenSymbol: estimate.token.symbol,
      baseFee: formatBaseUnits(base, estimate.token.decimals),
      percentageFee: formatBaseUnits(pct, estimate.token.decimals),
      totalEstimatedFee: formatBaseUnits(base + pct, estimate.token.decimals),
      mode: this.mode,
      isAuthoritative: true,
    };
  }

  async submitPayment(preparation: PaymentPreparation): Promise<PaymentSubmissionResult> {
    const status = await this.getNetworkStatus(preparation.network);
    if (!status.operational) {
      throw new AnomaSdkError(status.reason);
    }
    const payload = preparation.opaquePayload as {
      chainNetwork: string;
      parameters: AnomaParameters;
    };
    const record = await this.submissionService.submit({
      idempotencyKey: preparation.idempotencyKey,
      network: payload.chainNetwork,
      parameters: payload.parameters,
    });

    const requestId = record.requestUuid ?? preparation.preparationId;
    this.history.unshift({
      id: requestId,
      title: `Private Transfer (${preparation.recipientCount} recipient${preparation.recipientCount > 1 ? "s" : ""})`,
      subtitle: `${preparation.network.toUpperCase()} · Submitted to Anoma prover`,
      direction: "sent",
      amountDecimal: preparation.totalAmountDecimal,
      tokenSymbol: preparation.tokenSymbol,
      status: "pending_proof",
      mode: this.mode,
      isAuthoritativeOnChain: true,
      requestId,
      createdAt: new Date().toISOString(),
    });

    return {
      requestId,
      idempotencyKey: preparation.idempotencyKey,
      status: "pending_proof",
      mode: this.mode,
      isAuthoritativeOnChain: true,
      submittedAt: new Date().toISOString(),
    };
  }

  async getPaymentStatus(requestId: string): Promise<PaymentStatusRecord> {
    const status = await this.statusService.getStatus(requestId);
    const mapped = mapAnomaStatus(status.state);
    return {
      requestId: status.uuid,
      status: mapped,
      mode: this.mode,
      isAuthoritativeOnChain: true,
      onChainTxHash: status.onChainTxHash,
      errorMessage: status.errorMessage,
      updatedAt: new Date().toISOString(),
    };
  }

  async getPaymentHistory(): Promise<PaymentHistoryEntry[]> {
    return [...this.history];
  }
}
