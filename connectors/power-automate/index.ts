// CON-09 Power Automate flow connector: the factory (FR-001, FR-013, NFR-INT-05).
// This is the one place that looks at the connector mode (CON09_MODE). Everything else is the same code
// in simulated and sandbox mode; only the address and the credential source differ.
// Live mode is refused in every simulation environment, and a live connector is not built in F-012.
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorEnvironment, ConnectorMode, TargetLimits } from "../shared/types";
import { PowerAutomateClient } from "./client";
import type { CredentialSource } from "./credential";
import { requireTargetLimits } from "./limits";

export { PowerAutomateClient } from "./client";
export type { FlowCallOptions, FlowField, FlowRunPage, FlowStartOutcome } from "./client";
export { createLocalStoreCredentialSource } from "./credential";
export type { CredentialSource } from "./credential";
export { FLOWS_CONTRACT_PATH } from "./mapping";
export type { FlowRunView } from "./mapping";

export type PowerAutomateConnector = PowerAutomateClient;

export interface PowerAutomateOptions {
  /** CON09_MODE. */
  mode: ConnectorMode;
  /** The environment the service runs in, so live can be refused (F-002 `selectConnectorMode`). */
  environment: ConnectorEnvironment;
  /** CON09_BASE_URL: the flows mock in simulated mode, the sandbox address in sandbox mode. */
  baseUrl: string;
  /** CON09_ENVIRONMENT_NAME. */
  environmentName: string;
  /** Target limits (DEC-F012-01). Required in every mode; none is invented. */
  limits?: TargetLimits;
  credentialSource: CredentialSource;
  /** Replaceable for tests. Defaults to the global `fetch`. */
  fetchFn?: typeof fetch;
  /** Replaceable for tests, so retry and headroom waits need no real waiting. */
  now?: () => number;
  wait?: (milliseconds: number) => Promise<void>;
  manualTriggerName?: string;
  recurrenceTriggerName?: string;
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/** Builds the connector for the mode, or refuses with an explicit error. */
export function createPowerAutomateConnector(options: PowerAutomateOptions): PowerAutomateConnector {
  const mode = selectConnectorMode(options.environment, options.mode);
  const limits = requireTargetLimits(options.limits);

  if (mode === "simulated" && !LOOPBACK_HOSTS.has(new URL(options.baseUrl).hostname)) {
    throw new Error("CON-09 in simulated mode talks to a loopback address only (the flows mock)");
  }
  if (mode === "sandbox" && new URL(options.baseUrl).protocol !== "https:") {
    throw new Error("CON-09 in sandbox mode needs an https address");
  }

  return new PowerAutomateClient({
    baseUrl: options.baseUrl,
    environmentName: options.environmentName,
    limits,
    credentialSource: options.credentialSource,
    fetchFn: options.fetchFn ?? fetch,
    now: options.now ?? Date.now,
    wait: options.wait ?? ((milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))),
    manualTriggerName: options.manualTriggerName ?? "manual",
    recurrenceTriggerName: options.recurrenceTriggerName ?? "Recurrence",
  });
}
