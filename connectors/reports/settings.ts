// The settings of the reports connector, CON-10 (data-model §11; connector specification; FR-034, FR-037).
// Read once, from the CON10_* variables, when the connector is made. Each refusal names what is wrong in plain words.
// Live is refused always; sandbox is refused until a person has recorded every condition (OI-01, OI-02, OI-06).
// The factory that uses these settings is index.ts (T023).
import { selectConnectorMode } from "../shared/mode";
import type { TargetLimits } from "../shared/types";

/** The variables the connector reads. Any other variable is ignored. */
export type ReportsVariables = Partial<Record<string, string | undefined>>;

export interface ReportsSettings {
  mode: "simulated" | "sandbox";
  /** Scheme, host and port of the reporting service, with no path. Always https. */
  baseUrl: string;
  /** The workspace, report and dataset the three reads address (P16). */
  workspaceId: string;
  reportId: string;
  datasetId: string;
  /**
   * The location handed to the data-class filter. Simulated: "Australia", because the mock is on loopback on this
   * machine. Sandbox: CON10_PROCESSING_LOCATION, which this file has already required to be Australia.
   */
  processingLocation: string | undefined;
  /** The classes SYS-008 may receive (catalogue). Never public, general-personal, opinion, security or restricted. */
  approvedDataClasses: readonly string[];
  /** One attempt is cut off here (DEC-F027-06). */
  attemptTimeoutMilliseconds: number;
  /** All the CON-10 calls of one view, retry included. */
  viewBudgetMilliseconds: number;
  retryLimit: number;
  /** The first wait before a retry; F-002's back-off doubles it. */
  backOffMilliseconds: number;
  /** ±20% spread on the back-off. */
  jitterRatio: number;
  breakerFailureThreshold: number;
  breakerOpenMilliseconds: number;
  requestLimit: TargetLimits["rateLimit"];
  /** More rows than this in one reply is bad_data. */
  maxRows: number;
  /** A reply body longer than this is bad_data; the read stops at the limit. */
  maxReplyBytes: number;
  /** Simulated mode only: the mock's run credential, sent as x-srih-mock-run by index.ts. */
  mockRunCredential?: string;
  minTlsVersion: "TLSv1.2";
}

/** A setting the connector cannot start with. The message names the variable and never a secret value. */
export class ReportsSettingsError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "ReportsSettingsError";
  }
}

// The classes of catalogue SYS-008 (data-model §3).
export const SYS_008_APPROVED_DATA_CLASSES = ["general", "sensitive"] as const;

/** The limits of data-model §11 and DEC-F027-06. */
export const DEFAULT_ATTEMPT_TIMEOUT_MILLISECONDS = 4000;
export const ATTEMPT_TIMEOUT_RANGE = { lowest: 1000, highest: 4000 } as const;
export const VIEW_BUDGET_MILLISECONDS = 9000;
export const RETRY_LIMIT = 1;
export const BACK_OFF_MILLISECONDS = 250;
export const BACK_OFF_JITTER_RATIO = 0.2;
export const BREAKER_FAILURE_THRESHOLD = 5;
export const BREAKER_OPEN_MILLISECONDS = 30_000;
export const MAX_ROWS_RANGE = { lowest: 1, highest: 100_000 } as const;
export const MAX_REPLY_BYTES_RANGE = { lowest: 1, highest: 50_000_000 } as const;

/** **PROPOSAL** (data-model §11): a simulation-only limit; sandbox must be given the vendor's. */
export const SIMULATION_ONLY_REQUEST_LIMIT: TargetLimits["rateLimit"] = { requests: 1000, unit: "second" };

const DEFAULT_SIMULATED_URL = "https://127.0.0.1:3449";
// ASSUMPTION (implementation-notes.md): data-model §11 says "the seed's ids" and the seed does not exist until T011.
// These fixed synthetic ids are the ones the reports seed (T011) writes into its `report` part.
export const SIMULATED_WORKSPACE_ID = "0e5a1000-0000-5000-8000-0000000f0271";
export const SIMULATED_REPORT_ID = "0e5a1000-0000-5000-8000-0000000f0272";
export const SIMULATED_DATASET_ID = "0e5a1000-0000-5000-8000-0000000f0273";

/** The conditions a person records before sandbox may be used, each with the value that meets it. */
const SANDBOX_CONDITIONS = [
  { variable: "CON10_PROCESSING_LOCATION", met: "Australia", meaning: "the reporting service's processing location is recorded as Australia" },
  { variable: "CON10_PERMISSION_APPROVED", met: "true", meaning: "the delegated permission is approved in the register" },
] as const;

/** Reads the connector's settings, or throws ReportsSettingsError naming what is wrong. */
export function readReportsSettings(variables: ReportsVariables): ReportsSettings {
  const mode = modeOf(variables.CON10_MODE);
  if (mode === "sandbox") refuseSandboxUnlessRecorded(variables);

  const baseUrl = mode === "sandbox"
    ? httpsAddress("CON10_SANDBOX_URL", required(variables, "CON10_SANDBOX_URL", "sandbox needs the reporting service's address"))
    : httpsAddress("CON10_SIMULATED_URL", variables.CON10_SIMULATED_URL ?? DEFAULT_SIMULATED_URL);

  return {
    mode,
    baseUrl,
    workspaceId: idOf(mode, variables, "CON10_WORKSPACE_ID", SIMULATED_WORKSPACE_ID),
    reportId: idOf(mode, variables, "CON10_REPORT_ID", SIMULATED_REPORT_ID),
    datasetId: idOf(mode, variables, "CON10_DATASET_ID", SIMULATED_DATASET_ID),
    processingLocation: mode === "simulated" ? "Australia" : variables.CON10_PROCESSING_LOCATION,
    approvedDataClasses: SYS_008_APPROVED_DATA_CLASSES,
    attemptTimeoutMilliseconds: wholeNumberOf("CON10_ATTEMPT_TIMEOUT_MS", variables.CON10_ATTEMPT_TIMEOUT_MS, DEFAULT_ATTEMPT_TIMEOUT_MILLISECONDS, ATTEMPT_TIMEOUT_RANGE),
    viewBudgetMilliseconds: VIEW_BUDGET_MILLISECONDS,
    retryLimit: RETRY_LIMIT,
    backOffMilliseconds: BACK_OFF_MILLISECONDS,
    jitterRatio: BACK_OFF_JITTER_RATIO,
    breakerFailureThreshold: BREAKER_FAILURE_THRESHOLD,
    breakerOpenMilliseconds: BREAKER_OPEN_MILLISECONDS,
    requestLimit: requestLimitOf(mode, variables.CON10_REQUEST_LIMIT),
    maxRows: wholeNumberOf("CON10_MAX_ROWS", variables.CON10_MAX_ROWS, MAX_ROWS_RANGE.highest, MAX_ROWS_RANGE),
    maxReplyBytes: wholeNumberOf("CON10_MAX_REPLY_BYTES", variables.CON10_MAX_REPLY_BYTES, MAX_REPLY_BYTES_RANGE.highest, MAX_REPLY_BYTES_RANGE),
    mockRunCredential: variables.CON10_MOCK_RUN_CREDENTIAL,
    minTlsVersion: "TLSv1.2",
  };
}

function modeOf(value: string | undefined): "simulated" | "sandbox" {
  const requested = value ?? "simulated";
  if (requested === "live") {
    // F-002's guard gives the reason; it always refuses live in this build's environments.
    try {
      selectConnectorMode("simulation", "live");
    } catch (error) {
      throw new ReportsSettingsError(`CON10_MODE=live is refused. ${(error as Error).message}`);
    }
  }
  if (requested !== "simulated" && requested !== "sandbox") {
    throw new ReportsSettingsError("CON10_MODE must be simulated or sandbox.");
  }
  return requested;
}

/** Sandbox is refused while any condition is unmet; every unmet one is named (data-model §11). */
function refuseSandboxUnlessRecorded(variables: ReportsVariables): void {
  const unmet: string[] = SANDBOX_CONDITIONS
    .filter((condition) => variables[condition.variable] !== condition.met)
    .map((condition) => `${condition.variable} must be ${condition.met} (${condition.meaning})`);
  if (variables.CON10_REQUEST_LIMIT === undefined || variables.CON10_REQUEST_LIMIT === "") {
    unmet.push("CON10_REQUEST_LIMIT must be set to the vendor's published request limit, by a person");
  }
  if (unmet.length > 0) throw new ReportsSettingsError(`Sandbox mode is refused: ${unmet.join("; ")}.`);
  // The run credential belongs to the mock; it must never travel to the real service (CF-19).
  if (variables.CON10_MOCK_RUN_CREDENTIAL !== undefined) {
    throw new ReportsSettingsError("Sandbox mode is refused: CON10_MOCK_RUN_CREDENTIAL is for the mock only and must not be set.");
  }
}

function required(variables: ReportsVariables, name: string, why: string): string {
  const value = variables[name];
  if (value === undefined || value === "") throw new ReportsSettingsError(`${name} is missing: ${why}.`);
  return value;
}

function httpsAddress(name: string, value: string): string {
  let address: URL;
  try {
    address = new URL(value);
  } catch {
    throw new ReportsSettingsError(`${name} is not an address.`);
  }
  if (address.protocol !== "https:") throw new ReportsSettingsError(`${name} must be an https address.`);
  return address.origin;
}

/** The ids are the simulated seed's by default; sandbox has no default because a person sets them (P16). */
function idOf(mode: "simulated" | "sandbox", variables: ReportsVariables, name: string, simulatedDefault: string): string {
  if (variables[name] !== undefined && variables[name] !== "") return variables[name] as string;
  if (mode === "simulated") return simulatedDefault;
  throw new ReportsSettingsError(`${name} is missing: sandbox needs the id set by a person.`);
}

function wholeNumberOf(name: string, value: string | undefined, fallback: number, range: { lowest: number; highest: number }): number {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < range.lowest || number > range.highest) {
    throw new ReportsSettingsError(`${name} must be a whole number from ${range.lowest.toLocaleString("en-AU")} to ${range.highest.toLocaleString("en-AU")}.`);
  }
  return number;
}

/**
 * The configured request limit, per second. Simulated mode may use the simulation-only default; sandbox must be
 * given the vendor's published limit by a person, so it has no default.
 */
function requestLimitOf(mode: "simulated" | "sandbox", value: string | undefined): TargetLimits["rateLimit"] {
  if (value === undefined) {
    if (mode === "simulated") return SIMULATION_ONLY_REQUEST_LIMIT;
    throw new ReportsSettingsError("CON10_REQUEST_LIMIT is missing: sandbox needs the vendor's published request limit, set by a person.");
  }
  const requests = Number(value);
  // F-002's per-user limiter halves the limit, so it must be at least 2.
  if (!Number.isInteger(requests) || requests < 2) {
    throw new ReportsSettingsError("CON10_REQUEST_LIMIT must be a whole number of requests per second, at least 2.");
  }
  return { requests, unit: "second" };
}
