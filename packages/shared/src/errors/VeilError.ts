export type VeilErrorCode =
  | "VALIDATION_ERROR"
  | "AUTHENTICATION_ERROR"
  | "AUTHORIZATION_ERROR"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "IDEMPOTENCY_CONFLICT"
  | "DEEP_LINK_INVALID"
  | "ANOMA_SDK_ERROR"
  | "ANOMA_UNINITIALIZED"
  | "NETWORK_ERROR"
  | "UNSUPPORTED_OPERATION"
  | "INTERNAL_ERROR";

export interface VeilErrorOptions {
  code: VeilErrorCode;
  statusCode?: number;
  cause?: unknown;
  details?: Record<string, unknown>;
  retryable?: boolean;
}

/** Base application error carrying a stable machine code and safe metadata. */
export class VeilError extends Error {
  readonly code: VeilErrorCode;
  readonly statusCode: number;
  readonly details?: Record<string, unknown>;
  readonly retryable: boolean;

  constructor(message: string, options: VeilErrorOptions) {
    super(message, { cause: options.cause });
    this.name = "VeilError";
    this.code = options.code;
    this.statusCode = options.statusCode ?? 500;
    this.details = options.details;
    this.retryable = options.retryable ?? false;
  }
}

export class ValidationError extends VeilError {
  constructor(message: string, details?: Record<string, unknown>, cause?: unknown) {
    super(message, { code: "VALIDATION_ERROR", statusCode: 400, details, cause });
    this.name = "ValidationError";
  }
}

export class AuthenticationError extends VeilError {
  constructor(message = "Authentication required", cause?: unknown) {
    super(message, { code: "AUTHENTICATION_ERROR", statusCode: 401, cause });
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends VeilError {
  constructor(message = "Permission denied", cause?: unknown) {
    super(message, { code: "AUTHORIZATION_ERROR", statusCode: 403, cause });
    this.name = "AuthorizationError";
  }
}

export class RateLimitError extends VeilError {
  constructor(message = "Rate limit exceeded", retryAfterSeconds?: number) {
    super(message, {
      code: "RATE_LIMITED",
      statusCode: 429,
      retryable: true,
      details: retryAfterSeconds ? { retryAfterSeconds } : undefined,
    });
    this.name = "RateLimitError";
  }
}

export class IdempotencyConflictError extends VeilError {
  constructor(message = "Operation already in progress or completed with different parameters") {
    super(message, { code: "IDEMPOTENCY_CONFLICT", statusCode: 409 });
    this.name = "IdempotencyConflictError";
  }
}

export class DeepLinkError extends VeilError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, { code: "DEEP_LINK_INVALID", statusCode: 400, details });
    this.name = "DeepLinkError";
  }
}

export class AnomaSdkError extends VeilError {
  constructor(message: string, cause?: unknown, retryable = false) {
    super(message, { code: "ANOMA_SDK_ERROR", statusCode: 502, cause, retryable });
    this.name = "AnomaSdkError";
  }
}

export class NetworkError extends VeilError {
  constructor(message: string, cause?: unknown, statusCode = 502) {
    super(message, { code: "NETWORK_ERROR", statusCode, cause, retryable: true });
    this.name = "NetworkError";
  }
}

/** Normalizes arbitrary thrown values into a safe {@link VeilError}. */
export function toVeilError(error: unknown, fallbackMessage = "Unexpected error"): VeilError {
  if (error instanceof VeilError) return error;
  if (error instanceof Error) {
    return new VeilError(error.message || fallbackMessage, {
      code: "INTERNAL_ERROR",
      statusCode: 500,
      cause: error,
    });
  }
  return new VeilError(fallbackMessage, {
    code: "INTERNAL_ERROR",
    statusCode: 500,
    cause: error,
  });
}
