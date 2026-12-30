const SENSITIVE_KEY_PATTERN =
  /(private|secret|seed|mnemonic|ikm|storagekey|nullifier|nk|password|token|authorization|apikey|service_role|signature|payload)/i;

const HEX_SECRET_PATTERN = /0x[0-9a-fA-F]{64,66}/g;
const DISCOVERY_PATH_PATTERN = /(\/tags\/)[^/?#\s]+/gi;
const BEARER_PATTERN = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  scope: string;
  message: string;
  context?: Record<string, unknown>;
}

/** Redacts secret strings and sensitive keys before structured logging. */
export function redactSensitiveValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[TRUNCATED]";
  if (value === null || value === undefined) return value;

  if (typeof value === "string") {
    return value
      .replace(BEARER_PATTERN, "Bearer [REDACTED]")
      .replace(DISCOVERY_PATH_PATTERN, "$1[REDACTED_KEY]")
      .replace(HEX_SECRET_PATTERN, "0x[REDACTED_HEX]");
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (value instanceof Uint8Array) {
    return `[Uint8Array(${value.byteLength})]`;
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactSensitiveValue(value.message, depth + 1),
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveValue(item, depth + 1));
  }

  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entryVal] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = redactSensitiveValue(entryVal, depth + 1);
      }
    }
    return out;
  }

  return value;
}

export interface Logger {
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
}

export function createLogger(scope: string, sink?: (entry: LogEntry) => void): Logger {
  const emit = (level: LogLevel, message: string, context?: Record<string, unknown>) => {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      scope,
      message: String(redactSensitiveValue(message)),
      context: context
        ? (redactSensitiveValue(context) as Record<string, unknown>)
        : undefined,
    };

    if (sink) {
      sink(entry);
      return;
    }

    const serialized = JSON.stringify(entry);
    if (level === "error") console.error(serialized);
    else if (level === "warn") console.warn(serialized);
    else console.info(serialized);
  };

  return {
    debug: (message, context) => emit("debug", message, context),
    info: (message, context) => emit("info", message, context),
    warn: (message, context) => emit("warn", message, context),
    error: (message, context) => emit("error", message, context),
  };
}
