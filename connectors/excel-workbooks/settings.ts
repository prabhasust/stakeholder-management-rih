// The settings of the Excel workbooks connector, CON-07 (FR-038, NFR-INT-03; S/connector-specifications/CON-07.md §8).
// The one mode setting picks the address and nothing else: the same code runs in simulated and sandbox mode. Live mode
// is refused everywhere in this repository, and so is a processing location that is not recorded Australia.
// The retry, call budget, breaker and per-user limiter (T093) are the shared `CallGuard`'s, built from `limits` here.
import { GRAPH_CONNECTOR_LIMITS, limitsWithLowerValues, SIMULATION_ONLY_REQUEST_LIMIT, type GraphConnectorLimits } from "../shared/call-guard";
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorDiagnostic } from "../shared/request-context";
import type { ConnectorEnvironment, ConnectorMode, TargetLimits } from "../shared/types";

/** One attempt is cut off here: below the mock's 10-second slow mode, so `slow` is a time-out (CON-07 §6). */
export const ATTEMPT_TIMEOUT_MILLISECONDS = GRAPH_CONNECTOR_LIMITS.attemptTimeoutMilliseconds;

export interface WorkbooksSettings {
  mode: Exclude<ConnectorMode, "live">;
  /** The Graph address with its version path, for example `https://127.0.0.1:3454/v1.0`. Always https. */
  baseUrl: string;
  /** A certificate to trust instead of the system's: the local certificate of the mock. */
  caCertificatePem?: string;
  /** The lowest TLS version the connector uses (NFR-INT-09). */
  minTlsVersion: "TLSv1.2";
  processingLocation: "Australia";
  attemptTimeoutMilliseconds: number;
  /** The retry, call-budget and breaker limits (DEC-F017-05). */
  limits: GraphConnectorLimits;
  /** The per-user request limit. **Test-only**: no limit is recorded for the service, so this only proves the limiter works (F-036 sets the headroom). */
  requestLimit: TargetLimits["rateLimit"];
  /** Receives one payload-free diagnostic per call. Nothing is logged when it is not set. */
  onDiagnostic?: (diagnostic: ConnectorDiagnostic) => void;
}

export interface WorkbooksOptions {
  environment: ConnectorEnvironment;
  /** CON07_MODE: simulated, sandbox or live (live is refused). */
  mode: string;
  /** CON07_SIMULATED_URL: the workbooks mock, `https://127.0.0.1:3454/v1.0`. */
  simulatedUrl: string;
  /** CON07_SANDBOX_URL: the Graph address of the UST simulation tenant, set by a person. */
  sandboxUrl?: string;
  /** CON07_PROCESSING_LOCATION. Must be recorded, and must be Australia. */
  processingLocation?: string;
  caCertificatePem?: string;
  /** Test-only: lowers the limits so a fault test takes milliseconds. A value above the approved one is ignored. */
  lowerLimits?: Partial<GraphConnectorLimits>;
  requestLimit?: TargetLimits["rateLimit"];
  onDiagnostic?: WorkbooksSettings["onDiagnostic"];
}

function parseMode(text: string): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`CON07_MODE must be simulated, sandbox or live; it was "${text}".`);
}

/** Refuses an address that is not https before any request is made, and drops a trailing slash. */
export function assertHttps(address: string, settingName: string): string {
  const url = new URL(address);
  if (url.protocol !== "https:") throw new Error(`${settingName} must be https; plain http is refused.`);
  return `${url.origin}${url.pathname.replace(/\/$/, "")}`;
}

/** Builds the settings for the mode, or refuses with an explicit error. */
export function buildWorkbooksSettings(options: WorkbooksOptions): WorkbooksSettings {
  const mode = selectConnectorMode(options.environment, parseMode(options.mode));
  // selectConnectorMode refuses live everywhere; this line keeps the refusal visible here too.
  if (mode === "live") throw new Error("Live mode is refused for the Excel workbooks connector.");
  if (options.processingLocation !== "Australia") {
    throw new Error("CON-07 is not created: the processing location must be recorded as Australia (CON07_PROCESSING_LOCATION).");
  }
  let address = options.simulatedUrl;
  if (mode === "sandbox") {
    if (!options.sandboxUrl) throw new Error("CON-07 in sandbox mode needs CON07_SANDBOX_URL.");
    address = options.sandboxUrl;
  }
  const limits = limitsWithLowerValues(options.lowerLimits);
  return {
    mode,
    baseUrl: assertHttps(address, "The Excel workbooks address"),
    caCertificatePem: options.caCertificatePem,
    minTlsVersion: "TLSv1.2",
    processingLocation: "Australia",
    attemptTimeoutMilliseconds: limits.attemptTimeoutMilliseconds,
    limits,
    requestLimit: options.requestLimit ?? SIMULATION_ONLY_REQUEST_LIMIT,
    onDiagnostic: options.onDiagnostic,
  };
}
