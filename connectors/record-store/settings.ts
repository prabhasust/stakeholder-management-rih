// The settings of the record store connector (FR-010, FR-011; connector specification §5, §6 and §8).
// The limits are the specification's proposals (R-07). The factory that reads the mode is `index.ts`.
import type { ConnectorDiagnostic } from "../shared/request-context";
import type { TargetLimits } from "../shared/types";

export interface RecordStoreConnectorSettings {
  /** The mode this connector was made for; shown by `health`. */
  mode: "simulated" | "sandbox";
  /** Scheme, host and port of the store, with no path. Must be https. */
  baseUrl: string;
  /** A certificate to trust in place of the system's, for the throw-away certificate of the mock. */
  caCertificatePem?: string;
  /** The lowest TLS version the connector will use (NFR-002). */
  minTlsVersion: "TLSv1.2" | "TLSv1.3";
  /** Where the store processes data. The factory refuses anything but Australia (FR-011). */
  processingLocation: "Australia";
  /** The data classes the store may receive (catalogue SYS-006; Decision Q4). Any other field is dropped. */
  approvedDataClasses: readonly string[];
  /** The store's request limit for one user. The connector uses half of it (NFR-003). */
  requestLimit: TargetLimits["rateLimit"];
  /** One attempt is cut off here (FR-006). */
  attemptTimeoutMilliseconds: number;
  /** The whole call, retries included. */
  callBudgetMilliseconds: number;
  retryLimit: number;
  /** The first wait before a retry; it doubles each time, with jitter. */
  backOffMilliseconds: number;
  breakerFailureThreshold: number;
  breakerOpenMilliseconds: number;
  /** Receives one payload-free diagnostic per call (FR-012). Nothing is logged when it is not set. */
  onDiagnostic?: (diagnostic: ConnectorDiagnostic) => void;
}

/**
 * The limit used in simulated mode only. **PROPOSAL**: SYS-006 has no product limit in the catalogue, so this value
 * is labelled simulation-only; the real limit is F-036's (DEC-F005-05), and sandbox mode refuses to start without one.
 */
export const SIMULATION_ONLY_REQUEST_LIMIT: TargetLimits["rateLimit"] = { requests: 1000, unit: "second" };

// The seven classes of catalogue SYS-006. `prohibited` is never held (Decision Q4, compliance owner, 2026-12-01).
export const APPROVED_DATA_CLASSES = [
  "public", "general", "general-personal", "opinion", "sensitive", "restricted", "security",
] as const;

export const DEFAULT_CONNECTOR_SETTINGS: RecordStoreConnectorSettings = {
  mode: "simulated",
  baseUrl: "https://127.0.0.1:3443",
  minTlsVersion: "TLSv1.2",
  processingLocation: "Australia",
  approvedDataClasses: APPROVED_DATA_CLASSES,
  requestLimit: SIMULATION_ONLY_REQUEST_LIMIT,
  attemptTimeoutMilliseconds: 8000,
  callBudgetMilliseconds: 30000,
  retryLimit: 2,
  // The shared wait doubles this on the first retry, so 250 gives the 500 ms the specification asks for.
  backOffMilliseconds: 250,
  breakerFailureThreshold: 5,
  breakerOpenMilliseconds: 30000,
};
