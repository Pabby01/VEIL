// Minimal declarations for runtime globals present on Web, React Native, and Node
// without pulling the full DOM lib into platform-neutral shared code.

declare const console: {
  info(...args: unknown[]): void;
  log(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
};

declare class URL {
  constructor(url: string, base?: string);
  protocol: string;
  host: string;
  pathname: string;
  search: string;
  hash: string;
  readonly searchParams: {
    get(name: string): string | null;
  };
  toString(): string;
}

interface VeilRequestInit {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

interface VeilResponse {
  ok: boolean;
  status: number;
  text(): Promise<string>;
}

declare function fetch(input: string, init?: VeilRequestInit): Promise<VeilResponse>;
