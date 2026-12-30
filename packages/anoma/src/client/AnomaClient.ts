import { Digest, initSdk, randomBytes } from "@anomaorg/anoma-app-sdk";
import { AnomaSdkError } from "@veil/shared";

export interface AnomaRuntimeDiagnostics {
  initialized: boolean;
  bindingsReady: boolean;
  sampleRandomByteLength: number;
}

let initializationPromise: Promise<void> | null = null;
let initialized = false;

/**
 * Initializes the underlying Anoma SDK and ARM native/WASM bindings once per runtime.
 * Safe to invoke concurrently; retries cleanly if a prior attempt rejected.
 */
export async function initAnomaAdapter(): Promise<void> {
  if (initialized) return;
  if (!initializationPromise) {
    initializationPromise = initSdk()
      .then(() => {
        initialized = true;
      })
      .catch((error) => {
        initializationPromise = null;
        throw new AnomaSdkError("Failed to initialize Anoma SDK bindings", error, true);
      });
  }
  await initializationPromise;
}

export function isAnomaAdapterInitialized(): boolean {
  return initialized;
}

export function assertAnomaInitialized(): void {
  if (!initialized) {
    throw new AnomaSdkError(
      "Anoma adapter is not initialized. Call initAnomaAdapter() first."
    );
  }
}

/** Exercises the loaded native/WASM ARM bindings without mutating state. */
export async function verifyArmBindingsHealth(): Promise<AnomaRuntimeDiagnostics> {
  await initAnomaAdapter();
  const entropy = randomBytes();
  const digest = Digest.fromBytes(entropy);
  const roundTrip = Digest.fromHex(digest.toHex());
  return {
    initialized,
    bindingsReady: roundTrip.toHex() === digest.toHex(),
    sampleRandomByteLength: entropy.length,
  };
}
