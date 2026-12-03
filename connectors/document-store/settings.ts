// The settings of the document store connector, CON-05 (FR-015, FR-016, NFR-001, NFR-004; connector specification).
// The one mode setting picks the address and nothing else: the same code runs in simulated and sandbox mode.
// Live mode is refused in every environment of this repository, and so is any processing location but Australia.
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorDiagnostic } from "../shared/request-context";
import type { ConnectorEnvironment, ConnectorMode, TargetLimits } from "../shared/types";

/** Time limits and retries, as DEC-F007-08 decided (research R-10). */
export const DOCUMENT_STORE_LIMITS = {
  /** One attempt is cut off here: below the mock's 10-second slow mode, so `slow` is a time-out (FR-011). */
  attemptTimeoutMilliseconds: 8_000,
  /** One call, its retries included. */
  callBudgetMilliseconds: 30_000,
  /** A move and its label call are answered within this, under the 15 minutes of FS-ACC-07. */
  moveBudgetMilliseconds: 840_000,
  retryLimit: 2,
  /** The first wait before a retry; it doubles each time. */
  backOffMilliseconds: 500,
  breakerFailureThreshold: 5,
  breakerOpenMilliseconds: 30_000,
  /** How often a copy's monitor is asked whether the copy is done. */
  copyPollMilliseconds: 2_000,
} as const;

/** The data classes SYS-004 may receive (DEC-F007-14). Any other field is dropped and named in the diagnostic. */
export const APPROVED_DATA_CLASSES = ["general", "sensitive", "restricted"] as const;

/**
 * The per-user request limit. **PROPOSAL, test-only**: SYS-004 has no recorded request limit (Q7, DEC-F007-13), so this
 * value only proves the limiter works; the headroom against a real limit is F-036's.
 */
export const SIMULATION_ONLY_REQUEST_LIMIT: TargetLimits["rateLimit"] = { requests: 1000, unit: "second" };

export interface DocumentStoreSettings {
  mode: Exclude<ConnectorMode, "live">;
  /** Scheme, host and port of the Graph address, with no path. Always https. */
  baseUrl: string;
  /** A certificate to trust instead of the system's: the local certificate of the mock. */
  caCertificatePem?: string;
  /** The lowest TLS version the connector uses (NFR-001). */
  minTlsVersion: "TLSv1.2" | "TLSv1.3";
  processingLocation: "Australia";
  approvedDataClasses: readonly string[];
  requestLimit: TargetLimits["rateLimit"];
  limits: typeof DOCUMENT_STORE_LIMITS;
  /**
   * Whether `Sites.Selected` is approved in the permission register (OI-02). Folder set-up outside simulated mode is
   * refused until a person says so here; it defaults to not approved (T064).
   */
  sitesSelectedApproved: boolean;
  /** Receives one payload-free diagnostic per call. Nothing is logged when it is not set. */
  onDiagnostic?: (diagnostic: ConnectorDiagnostic) => void;
}

/** What the factory is told: the environment and the mode setting, as text, and the addresses for each mode. */
export interface DocumentStoreOptions {
  environment: ConnectorEnvironment;
  /** CON05_MODE: simulated, sandbox or live (live is refused). */
  mode: string;
  /** The documents mock, `https://127.0.0.1:3444` by default. */
  simulatedUrl: string;
  /** The Graph address of the UST simulation tenant, set by a person. */
  sandboxUrl?: string;
  /** CON05_PROCESSING_LOCATION. Must be Australia. */
  processingLocation: string;
  sitesSelectedApproved?: boolean;
  caCertificatePem?: string;
  requestLimit?: TargetLimits["rateLimit"];
  onDiagnostic?: DocumentStoreSettings["onDiagnostic"];
}

function parseMode(text: string): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`CON05_MODE must be simulated, sandbox or live; it was "${text}".`);
}

/** Refuses an address that is not https (NFR-001) before any request is made. */
export function assertHttps(address: string): string {
  const url = new URL(address);
  if (url.protocol !== "https:") throw new Error("The document store address must be https; plain http is refused.");
  return url.origin;
}

/** Builds the settings for the mode, or refuses with an explicit error. */
export function buildDocumentStoreSettings(options: DocumentStoreOptions): DocumentStoreSettings {
  const mode = selectConnectorMode(options.environment, parseMode(options.mode));
  // selectConnectorMode refuses live everywhere; this line keeps the refusal visible here too.
  if (mode === "live") throw new Error("Live mode is refused for the document store connector.");
  if (options.processingLocation !== "Australia") {
    throw new Error("CON-05 is not created: the processing location must be Australia.");
  }
  let address = options.simulatedUrl;
  if (mode === "sandbox") {
    if (!options.sandboxUrl) throw new Error("CON-05 in sandbox mode needs its sandbox address.");
    address = options.sandboxUrl;
  }
  return {
    mode,
    baseUrl: assertHttps(address),
    caCertificatePem: options.caCertificatePem,
    minTlsVersion: "TLSv1.2",
    processingLocation: "Australia",
    approvedDataClasses: [...APPROVED_DATA_CLASSES],
    requestLimit: options.requestLimit ?? SIMULATION_ONLY_REQUEST_LIMIT,
    limits: DOCUMENT_STORE_LIMITS,
    sitesSelectedApproved: options.sitesSelectedApproved ?? false,
    onDiagnostic: options.onDiagnostic,
  };
}
