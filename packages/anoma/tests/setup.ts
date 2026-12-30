import { readFile } from "node:fs/promises";

// Node's native fetch rejects file:// URLs emitted by @anomaorg/arm-bindings when
// resolving index_bg.wasm via import.meta.url. Matches anoma-app-sdk/src/tests/setup.ts.
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
  const url = input instanceof URL ? input : new URL(String(input));
  if (url.protocol !== "file:") return realFetch(input, init);
  return new Response(await readFile(url), {
    headers: { "content-type": "application/wasm" },
  });
}) as typeof fetch;
