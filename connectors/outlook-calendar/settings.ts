// The settings of the Outlook calendar connector, CON-03 (FR-017, FR-018, NFR-001, NFR-004; data-model §4).
// The one mode setting picks the address and nothing else: the same code runs in simulated and sandbox mode.
// Live mode is refused everywhere in this repository, and so is a processing location that is not recorded Australia.
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorDiagnostic } from "../shared/request-context";
import type { ConnectorEnvironment, ConnectorMode, TargetLimits } from "../shared/types";

/** Time limits and retries, reused from DEC-F007-08 (DEC-F017-05). */
export const OUTLOOK_CALENDAR_LIMITS = {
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

/** The data classes SYS-021 may receive (catalogue; Q3). Any other field is dropped and named in the diagnostic. */
export const CALENDAR_APPROVED_DATA_CLASSES = ["general", "general-personal"] as const;

/**
 * The longest subscription lifetime the connector asks for, in minutes, and the value when the setting is left out
 * (DEC-F017-10, [Confirm] by a person before sandbox). CON03_SUBSCRIPTION_LIFETIME_MINUTES may lower it, never raise
 * it (mid-build decision 3).
 */
export const SUBSCRIPTION_LIFETIME_MINUTES = 4_230;

/**
 * The longest a caller's `lookup` may take for one subscription in `takeNotification` (threat D-04). **Proposal**
 * (DEC-F017-23): no approved source gives a value; the architect confirms it before G5. A lower value is accepted;
 * a higher one stops the factory.
 */
export const MAX_LOOKUP_TIME_LIMIT_MILLISECONDS = 1_000;

/**
 * The per-user request limit. **Test-only**: SYS-021 has no recorded request limit (Q8), so this value only proves
 * the limiter works; the headroom against a real limit is F-036's.
 */
export const SIMULATION_ONLY_REQUEST_LIMIT: TargetLimits["rateLimit"] = { requests: 1000, unit: "second" };

export interface OutlookCalendarSettings {
  mode: Exclude<ConnectorMode, "live">;
  /** The Graph address with its version path, for example `https://127.0.0.1:3446/v1.0`. Always https. */
  baseUrl: string;
  caCertificatePem?: string;
  /** The lowest TLS version the connector uses (NFR-001). */
  minTlsVersion: "TLSv1.2";
  processingLocation: "Australia";
  approvedDataClasses: readonly string[];
  requestLimit: TargetLimits["rateLimit"];
  limits: typeof OUTLOOK_CALENDAR_LIMITS;
  /** CON03_NOTIFICATION_ADDRESS: where the calendar service sends notifications (F-018's route). Always https. */
  notificationAddress: string;
  subscriptionLifetimeMinutes: number;
  lookupTimeLimitMilliseconds: number;
  /** Receives one payload-free diagnostic per call and per refused notification entry. */
  onDiagnostic?: (diagnostic: ConnectorDiagnostic) => void;
}

export interface OutlookCalendarOptions {
  environment: ConnectorEnvironment;
  /** CON03_MODE: simulated, sandbox or live (live is refused). */
  mode: string;
  /** CON03_SIMULATED_URL: the calendar mock, `https://127.0.0.1:3446/v1.0`. */
  simulatedUrl: string;
  /** CON03_SANDBOX_URL, set by a person. */
  sandboxUrl?: string;
  /** CON03_PROCESSING_LOCATION. Must be recorded, and must be Australia. */
  processingLocation?: string;
  notificationAddress: string;
  /** CON03_LOOKUP_TIME_LIMIT_MILLISECONDS; 1,000 when left out. */
  lookupTimeLimitMilliseconds?: number;
  /** CON03_SUBSCRIPTION_LIFETIME_MINUTES; 4,230 when left out. */
  subscriptionLifetimeMinutes?: number;
  caCertificatePem?: string;
  requestLimit?: TargetLimits["rateLimit"];
  onDiagnostic?: OutlookCalendarSettings["onDiagnostic"];
}

function parseMode(text: string): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`CON03_MODE must be simulated, sandbox or live; it was "${text}".`);
}

/** Refuses an address that is not https (NFR-001) before any request is made, and drops a trailing slash. */
export function assertHttps(address: string, settingName: string): string {
  const url = new URL(address);
  if (url.protocol !== "https:") throw new Error(`${settingName} must be https; plain http is refused.`);
  return `${url.origin}${url.pathname.replace(/\/$/, "")}`;
}

function checkedLookupLimit(value: number | undefined): number {
  const limit = value ?? MAX_LOOKUP_TIME_LIMIT_MILLISECONDS;
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LOOKUP_TIME_LIMIT_MILLISECONDS) {
    throw new Error(`CON03_LOOKUP_TIME_LIMIT_MILLISECONDS must be a whole number from 1 to ${MAX_LOOKUP_TIME_LIMIT_MILLISECONDS}; a higher value is refused.`);
  }
  return limit;
}

function checkedLifetime(value: number | undefined): number {
  const minutes = value ?? SUBSCRIPTION_LIFETIME_MINUTES;
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > SUBSCRIPTION_LIFETIME_MINUTES) {
    throw new Error(`CON03_SUBSCRIPTION_LIFETIME_MINUTES must be a whole number from 1 to ${SUBSCRIPTION_LIFETIME_MINUTES}; a higher value is refused.`);
  }
  return minutes;
}

/** Builds the settings for the mode, or refuses with an explicit error. */
export function buildOutlookCalendarSettings(options: OutlookCalendarOptions): OutlookCalendarSettings {
  const mode = selectConnectorMode(options.environment, parseMode(options.mode));
  // selectConnectorMode refuses live everywhere; this line keeps the refusal visible here too.
  if (mode === "live") throw new Error("Live mode is refused for the Outlook calendar connector.");
  if (options.processingLocation !== "Australia") {
    throw new Error("CON-03 is not created: the processing location must be recorded as Australia (CON03_PROCESSING_LOCATION).");
  }
  let address = options.simulatedUrl;
  if (mode === "sandbox") {
    if (!options.sandboxUrl) throw new Error("CON-03 in sandbox mode needs CON03_SANDBOX_URL.");
    address = options.sandboxUrl;
  }
  return {
    mode,
    baseUrl: assertHttps(address, "The Outlook calendar address"),
    caCertificatePem: options.caCertificatePem,
    minTlsVersion: "TLSv1.2",
    processingLocation: "Australia",
    approvedDataClasses: [...CALENDAR_APPROVED_DATA_CLASSES],
    requestLimit: options.requestLimit ?? SIMULATION_ONLY_REQUEST_LIMIT,
    limits: OUTLOOK_CALENDAR_LIMITS,
    notificationAddress: assertHttps(options.notificationAddress, "CON03_NOTIFICATION_ADDRESS"),
    subscriptionLifetimeMinutes: checkedLifetime(options.subscriptionLifetimeMinutes),
    lookupTimeLimitMilliseconds: checkedLookupLimit(options.lookupTimeLimitMilliseconds),
    onDiagnostic: options.onDiagnostic,
  };
}
