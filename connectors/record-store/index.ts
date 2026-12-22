// CON-08, the record store connector: the factory (FR-010, FR-011, NFR-INT-05, NFR-ARC-02).
// This is the one place that looks at the connector mode (CON08_MODE). Everything else is the same code in
// simulated and sandbox mode; only the address differs. Live mode is refused in every environment of this
// product, and a live connector is not built here.
import { readFileSync } from "node:fs";
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorEnvironment, ConnectorMode, TargetLimits } from "../shared/types";
import { assertHttps } from "./web-api-client";
import { RecordStoreConnector } from "./record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS, SIMULATION_ONLY_REQUEST_LIMIT, type RecordStoreConnectorSettings } from "./settings";

export { RecordStoreConnector } from "./record-store-connector";
export type { CallContext, RecordStorePort } from "./port";
// F-045 CR-F045-02: the policy watch read's context and three-operation port.
export { createPolicyWatchCallContext, type PolicyWatchCallContext, type PolicyWatchStorePort } from "./policy-watch-store";

export interface RecordStoreOptions {
  /** The environment the service runs in, so live can be refused (F-002 `selectConnectorMode`). */
  environment: ConnectorEnvironment;
  /** CON08_MODE, as text. */
  mode: string;
  /** CON08_SIMULATED_URL: the records mock. */
  simulatedUrl: string;
  /** CON08_SANDBOX_URL: the store of the UST test environment. */
  sandboxUrl?: string;
  /** CON08_PROCESSING_LOCATION. Must be Australia. */
  processingLocation: string;
  /** CON08_REQUEST_LIMIT_PER_SECOND: required in sandbox mode, supplied by F-036. */
  requestLimitPerSecond?: number;
  caCertificatePem?: string;
  onDiagnostic?: RecordStoreConnectorSettings["onDiagnostic"];
}

type Variables = Record<string, string | undefined>;

/** Reads the CON08_* variables. Nothing is invented: a missing address stays missing and the factory says so. */
export function readRecordStoreOptions(variables: Variables, environment: ConnectorEnvironment): RecordStoreOptions {
  const limit = variables.CON08_REQUEST_LIMIT_PER_SECOND;
  return {
    environment,
    mode: variables.CON08_MODE ?? "simulated",
    simulatedUrl: variables.CON08_SIMULATED_URL ?? DEFAULT_CONNECTOR_SETTINGS.baseUrl,
    sandboxUrl: variables.CON08_SANDBOX_URL,
    processingLocation: variables.CON08_PROCESSING_LOCATION ?? DEFAULT_CONNECTOR_SETTINGS.processingLocation,
    requestLimitPerSecond: limit === undefined ? undefined : Number(limit),
    // The mock's throw-away certificate, written by the mock at start (connector specification §8).
    caCertificatePem: variables.CON08_SIMULATED_CA_PATH ? readFileSync(variables.CON08_SIMULATED_CA_PATH, "utf8") : undefined,
  };
}

function parseMode(text: string): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`CON08_MODE must be simulated, sandbox or live; it was "${text}".`);
}

/** Builds the connector for the mode, or refuses with an explicit error. */
export function createRecordStoreConnector(options: RecordStoreOptions): RecordStoreConnector {
  const mode = selectConnectorMode(options.environment, parseMode(options.mode));
  if (mode === "live") throw new Error("Live mode is refused.");
  if (options.processingLocation !== "Australia") {
    throw new Error("CON-08 is not created: the processing location must be Australia.");
  }

  let baseUrl = options.simulatedUrl;
  let requestLimit: TargetLimits["rateLimit"] = SIMULATION_ONLY_REQUEST_LIMIT;
  if (mode === "sandbox") {
    if (!options.sandboxUrl) throw new Error("CON-08 in sandbox mode needs CON08_SANDBOX_URL.");
    if (!options.requestLimitPerSecond || options.requestLimitPerSecond < 2) {
      throw new Error("CON-08 in sandbox mode needs a configured request limit (CON08_REQUEST_LIMIT_PER_SECOND); it is supplied by F-036.");
    }
    baseUrl = options.sandboxUrl;
    requestLimit = { requests: options.requestLimitPerSecond, unit: "second" };
  }
  assertHttps(baseUrl);

  return new RecordStoreConnector({
    ...DEFAULT_CONNECTOR_SETTINGS,
    mode,
    baseUrl,
    requestLimit,
    caCertificatePem: options.caCertificatePem,
    onDiagnostic: options.onDiagnostic,
  });
}
