// The settings of the Outlook mail connector, CON-02 (FR-017, FR-018, NFR-001, NFR-004; data-model §4).
// The one mode setting picks the address and nothing else: the same code runs in simulated and sandbox mode.
// Live mode is refused everywhere in this repository, and so is a processing location that is not recorded Australia.
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorDiagnostic } from "../shared/request-context";
import type { ConnectorEnvironment, ConnectorMode, TargetLimits } from "../shared/types";

/** Time limits and retries, reused from DEC-F007-08 (DEC-F017-05). */
export const OUTLOOK_MAIL_LIMITS = {
  /** One attempt is cut off here: below the mock's 10-second slow mode, so `slow` is a time-out (FR-014). */
  attemptTimeoutMilliseconds: 8_000,
  /** One call, its retries included. */
  callBudgetMilliseconds: 30_000,
  retryLimit: 2,
  /** The first wait before a retry; it doubles each time, and is never shorter than `Retry-After`. */
  backOffMilliseconds: 500,
  breakerFailureThreshold: 5,
  breakerOpenMilliseconds: 30_000,
} as const;

/** The data classes SYS-002 may receive (catalogue; Q3). Any other field is dropped and named in the diagnostic. */
export const MAIL_APPROVED_DATA_CLASSES = ["general", "general-personal", "sensitive"] as const;

/**
 * The largest attachment content the connector reads: 4 MiB, CON-05's document ceiling, so the connector never reads
 * content the hub could not store. **Proposal** (DEC-F017-19): the architect confirms or changes it before G5.
 * A lower value is accepted; a higher one stops the factory.
 */
export const MAX_ATTACHMENT_CEILING_BYTES = 4_194_304;

/**
 * The per-user request limit. **Test-only**: SYS-002 has no recorded request limit (Q8), so this value only proves
 * the limiter works; the headroom against a real limit is F-036's.
 */
export const SIMULATION_ONLY_REQUEST_LIMIT: TargetLimits["rateLimit"] = { requests: 1000, unit: "second" };

export interface OutlookMailSettings {
  mode: Exclude<ConnectorMode, "live">;
  /** The Graph address with its version path, for example `https://127.0.0.1:3445/v1.0`. Always https. */
  baseUrl: string;
  /** A certificate to trust instead of the system's: the local certificate of the mock. */
  caCertificatePem?: string;
  /** The lowest TLS version the connector uses (NFR-001). */
  minTlsVersion: "TLSv1.2";
  processingLocation: "Australia";
  approvedDataClasses: readonly string[];
  requestLimit: TargetLimits["rateLimit"];
  limits: typeof OUTLOOK_MAIL_LIMITS;
  attachmentCeilingBytes: number;
  /** Receives one payload-free diagnostic per call. Nothing is logged when it is not set. */
  onDiagnostic?: (diagnostic: ConnectorDiagnostic) => void;
}

/** What the factory is told: the environment, the settings as text where they come from the environment, and the addresses. */
export interface OutlookMailOptions {
  environment: ConnectorEnvironment;
  /** CON02_MODE: simulated, sandbox or live (live is refused). */
  mode: string;
  /** CON02_SIMULATED_URL: the mail mock, `https://127.0.0.1:3445/v1.0`. */
  simulatedUrl: string;
  /** CON02_SANDBOX_URL: the Graph address of the UST simulation tenant, set by a person. */
  sandboxUrl?: string;
  /** CON02_PROCESSING_LOCATION. Must be recorded, and must be Australia. */
  processingLocation?: string;
  /** CON02_ATTACHMENT_CEILING_BYTES; 4,194,304 when left out. */
  attachmentCeilingBytes?: number;
  caCertificatePem?: string;
  requestLimit?: TargetLimits["rateLimit"];
  onDiagnostic?: OutlookMailSettings["onDiagnostic"];
}

function parseMode(text: string): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`CON02_MODE must be simulated, sandbox or live; it was "${text}".`);
}

/** Refuses an address that is not https (NFR-001) before any request is made, and drops a trailing slash. */
export function assertHttps(address: string, settingName: string): string {
  const url = new URL(address);
  if (url.protocol !== "https:") throw new Error(`${settingName} must be https; plain http is refused.`);
  return `${url.origin}${url.pathname.replace(/\/$/, "")}`;
}

function checkedCeiling(value: number | undefined): number {
  const ceiling = value ?? MAX_ATTACHMENT_CEILING_BYTES;
  if (!Number.isInteger(ceiling) || ceiling < 1 || ceiling > MAX_ATTACHMENT_CEILING_BYTES) {
    throw new Error(`CON02_ATTACHMENT_CEILING_BYTES must be a whole number from 1 to ${MAX_ATTACHMENT_CEILING_BYTES}; a higher value is refused.`);
  }
  return ceiling;
}

/** Builds the settings for the mode, or refuses with an explicit error. */
export function buildOutlookMailSettings(options: OutlookMailOptions): OutlookMailSettings {
  const mode = selectConnectorMode(options.environment, parseMode(options.mode));
  // selectConnectorMode refuses live everywhere; this line keeps the refusal visible here too.
  if (mode === "live") throw new Error("Live mode is refused for the Outlook mail connector.");
  if (options.processingLocation !== "Australia") {
    throw new Error("CON-02 is not created: the processing location must be recorded as Australia (CON02_PROCESSING_LOCATION).");
  }
  let address = options.simulatedUrl;
  if (mode === "sandbox") {
    if (!options.sandboxUrl) throw new Error("CON-02 in sandbox mode needs CON02_SANDBOX_URL.");
    address = options.sandboxUrl;
  }
  return {
    mode,
    baseUrl: assertHttps(address, "The Outlook mail address"),
    caCertificatePem: options.caCertificatePem,
    minTlsVersion: "TLSv1.2",
    processingLocation: "Australia",
    approvedDataClasses: [...MAIL_APPROVED_DATA_CLASSES],
    requestLimit: options.requestLimit ?? SIMULATION_ONLY_REQUEST_LIMIT,
    limits: OUTLOOK_MAIL_LIMITS,
    attachmentCeilingBytes: checkedCeiling(options.attachmentCeilingBytes),
    onDiagnostic: options.onDiagnostic,
  };
}
