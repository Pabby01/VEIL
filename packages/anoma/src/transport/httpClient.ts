import {
  AnomaSdkError,
  createLogger,
  NetworkError,
  ValidationError,
} from "@veil/shared";
import type { z } from "zod";

const logger = createLogger("anoma:http");

function sanitizePathForLog(path: string): string {
  return path.replace(/(\/tags\/)[^/?#]+/i, "$1[REDACTED_KEY]");
}

export interface HttpClientOptions {
  baseUrl: string;
  timeoutMs?: number;
  maxGetRetries?: number;
  retryDelayMs?: number;
  fetchImpl?: typeof fetch;
  defaultHeaders?: Record<string, string>;
}

export interface RequestOptions {
  timeoutMs?: number;
  correlationId?: string;
  headers?: Record<string, string>;
  /** Only safe/idempotent operations may set retryable = true. */
  retryable?: boolean;
}

export class HttpStatusError extends AnomaSdkError {
  readonly httpStatus: number;
  readonly correlationId: string;
  readonly responseBody: unknown;

  constructor(
    message: string,
    httpStatus: number,
    correlationId: string,
    responseBody: unknown
  ) {
    super(message, undefined, httpStatus >= 500 || httpStatus === 429);
    this.name = "HttpStatusError";
    this.httpStatus = httpStatus;
    this.correlationId = correlationId;
    this.responseBody = responseBody;
  }
}

function generateCorrelationId(): string {
  const bytes = new Uint8Array(8);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Hardened JSON HTTP client with strict Zod response validation, timeouts,
 * correlation IDs, and retry restrictions (only safe GETs retry).
 */
export class AnomaHttpClient {
  readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly maxGetRetries: number;
  private readonly retryDelayMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly defaultHeaders: Record<string, string>;

  constructor(options: HttpClientOptions) {
    const trimmed = options.baseUrl.trim().replace(/\/+$/, "");
    if (!/^https?:\/\/.+/.test(trimmed)) {
      throw new ValidationError("Invalid Anoma service baseUrl", {
        baseUrl: options.baseUrl,
      });
    }
    this.baseUrl = trimmed;
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.maxGetRetries = options.maxGetRetries ?? 2;
    this.retryDelayMs = options.retryDelayMs ?? 300;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.defaultHeaders = options.defaultHeaders ?? {};
  }

  async getJson<TSchema extends z.ZodTypeAny>(
    path: string,
    schema: TSchema,
    options?: RequestOptions
  ): Promise<z.infer<TSchema>> {
    return this.requestJson("GET", path, undefined, schema, {
      ...options,
      retryable: options?.retryable ?? true,
    });
  }

  async postJson<TSchema extends z.ZodTypeAny>(
    path: string,
    body: string,
    schema: TSchema,
    options?: RequestOptions
  ): Promise<z.infer<TSchema>> {
    // POST requests default to retryable=false to prevent duplicate mutations/submissions.
    return this.requestJson("POST", path, body, schema, {
      ...options,
      retryable: options?.retryable ?? false,
    });
  }

  private async requestJson<TSchema extends z.ZodTypeAny>(
    method: "GET" | "POST",
    path: string,
    body: string | undefined,
    schema: TSchema,
    options: RequestOptions
  ): Promise<z.infer<TSchema>> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;
    const correlationId = options.correlationId ?? generateCorrelationId();
    const maxAttempts =
      method === "GET" && options.retryable ? this.maxGetRetries + 1 : 1;

    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        options.timeoutMs ?? this.timeoutMs
      );

      try {
        const res = await this.fetchImpl(url, {
          method,
          signal: controller.signal,
          headers: {
            accept: "application/json",
            "x-request-id": correlationId,
            ...(body !== undefined ? { "content-type": "application/json" } : {}),
            ...this.defaultHeaders,
            ...options.headers,
          },
          body,
        });

        const text = await res.text();
        let parsedJson: unknown = null;
        if (text.length > 0) {
          try {
            parsedJson = JSON.parse(text);
          } catch {
            parsedJson = text;
          }
        }

        if (!res.ok) {
          const err = new HttpStatusError(
            `${method} ${sanitizePathForLog(normalizedPath)} failed with HTTP ${res.status}`,
            res.status,
            correlationId,
            parsedJson
          );
          if (attempt < maxAttempts && err.retryable) {
            await this.sleep(this.retryDelayMs * attempt);
            lastError = err;
            continue;
          }
          throw err;
        }

        const validated = schema.safeParse(parsedJson);
        if (!validated.success) {
          logger.warn("Response schema validation failed", {
            path: sanitizePathForLog(normalizedPath),
            correlationId,
            issues: validated.error.issues,
          });
          throw new ValidationError("External Anoma API response failed schema validation", {
            path: sanitizePathForLog(normalizedPath),
            correlationId,
            issues: validated.error.issues,
          });
        }

        return validated.data;
      } catch (error) {
        if (error instanceof HttpStatusError || error instanceof ValidationError) {
          throw error;
        }
        const netErr = new NetworkError(
          `${method} ${sanitizePathForLog(normalizedPath)} network error`,
          error
        );
        lastError = netErr;
        if (attempt < maxAttempts) {
          await this.sleep(this.retryDelayMs * attempt);
          continue;
        }
        throw netErr;
      } finally {
        clearTimeout(timeout);
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new NetworkError(`${method} ${normalizedPath} failed`);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
