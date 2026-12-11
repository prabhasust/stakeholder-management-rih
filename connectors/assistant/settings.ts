// The settings of the assistant connector, CON-11 (data-model §12; connector specification §6 and §8).
// Read once, from the CON11_* variables, when the connector is made. Each refusal names what is missing in plain
// words. Live is refused always; sandbox is refused until a person has recorded every condition: the four
// of F-019 (FR-014, FR-015, FR-023; OI-01, OI-02, OI-05, A-11) and two of F-020 (FR-031). The factory that uses these settings is index.ts.
import { selectConnectorMode } from "../shared/mode";
import type { TargetLimits } from "../shared/types";

/** The variables the connector reads. Any other variable is ignored. */
export type AssistantVariables = Partial<Record<string, string | undefined>>;

/** Where the hub's own sources live, so `mapping.ts` can tell a hub citation from anything else (data-model §9). */
export interface CitationOrigins {
  /** The hub's own address; a record page is `<hubOrigin>/records/<table>/<id>`. */
  hubOrigin: string;
  /** The records store (SYS-006) environment's address. */
  recordStoreOrigin: string;
  /** The document store (SYS-004) hub site's address. */
  documentSiteOrigin: string;
}

export interface AssistantSettings {
  mode: "simulated" | "sandbox";
  /** Scheme, host and port of the assistant, with no path. Always https. */
  baseUrl: string;
  /** The published agent's schema name in the conversation address. */
  agentSchemaName: string;
  /**
   * The location handed to the data-class filter. Simulated: "Australia", because the mock is on loopback on this
   * machine. Sandbox: the value of CON11_PROCESSING_LOCATION, which this file has already required to be Australia.
   */
  processingLocation: string | undefined;
  /** The classes SYS-009 may receive (catalogue). Never opinion, security or prohibited. */
  approvedDataClasses: readonly string[];
  /** One attempt is cut off here (FR-008). */
  attemptTimeoutMilliseconds: number;
  /** The whole question, its retry included. */
  questionBudgetMilliseconds: number;
  retryLimit: number;
  /** The first wait before a retry; F-002's back-off doubles it, so 250 gives the 500 ms the specification asks for. */
  backOffMilliseconds: number;
  /** ±20% spread on the back-off (DEC-F019-06). */
  jitterRatio: number;
  breakerFailureThreshold: number;
  breakerOpenMilliseconds: number;
  /** The configured request limit; F-002's per-user limiter uses half of it per user. */
  requestLimit: TargetLimits["rateLimit"];
  /** Simulated mode only: the mock's run credential, sent as x-srih-mock-run by index.ts. */
  mockRunCredential?: string;
  minTlsVersion: "TLSv1.2";
  citationOrigins: CitationOrigins;
}

/** A setting the connector cannot start with. The message names the variable and never a secret value. */
export class AssistantSettingsError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "AssistantSettingsError";
  }
}

// The classes of catalogue SYS-009 (data-model §11).
export const SYS_009_APPROVED_DATA_CLASSES = ["general", "general-personal", "sensitive", "restricted"] as const;

/** The limits of connector specification §6 (all DEC-F019-06). */
export const DEFAULT_ATTEMPT_TIMEOUT_MILLISECONDS = 20_000;
export const ATTEMPT_TIMEOUT_RANGE = { lowest: 1000, highest: 25_000 } as const;
export const QUESTION_BUDGET_MILLISECONDS = 28_000;
export const RETRY_LIMIT = 1;
export const BACK_OFF_MILLISECONDS = 250;
export const BACK_OFF_JITTER_RATIO = 0.2;
export const BREAKER_FAILURE_THRESHOLD = 5;
export const BREAKER_OPEN_MILLISECONDS = 30_000;

/** **PROPOSAL** (connector specification §6): a simulation-only limit; sandbox must be given the vendor's. */
export const SIMULATION_ONLY_REQUEST_LIMIT: TargetLimits["rateLimit"] = { requests: 1000, unit: "second" };

const DEFAULT_SIMULATED_URL = "https://127.0.0.1:3447";
// ASSUMPTION (implementation-notes.md): no approved source names the agent; this is the simulated agent's name.
const DEFAULT_AGENT_SCHEMA_NAME = "srih_hubAssistant";
const AGENT_SCHEMA_NAME_PATTERN = /^[A-Za-z0-9_]{1,100}$/;
// The F-013 backend, the F-005 records mock and the F-007 documents mock on this machine (simulated mode).
const SIMULATED_CITATION_ORIGINS: CitationOrigins = {
  hubOrigin: "https://127.0.0.1:4443",
  recordStoreOrigin: "https://127.0.0.1:3443",
  documentSiteOrigin: "https://127.0.0.1:3444",
};

/**
 * The conditions a person records before sandbox may be used, each with the value that meets it. The first four are
 * F-019's. The last two are F-020's, for the capture operation (connector specification update §8, §12): a person sets
 * each only after its evidence exists, and nothing in the code can set either.
 */
const SANDBOX_CONDITIONS = [
  { variable: "CON11_PROCESSING_LOCATION", met: "Australia", meaning: "the assistant's processing location is recorded as Australia" },
  { variable: "CON11_CROSS_REGION_MOVEMENT_OFF", met: "true", meaning: "data movement across regions is confirmed off" },
  { variable: "CON11_PERMISSION_APPROVED", met: "true", meaning: "the delegated permission is approved in the register" },
  { variable: "CON11_SPEND_CAP_IN_FORCE", met: "true", meaning: "an AI spend cap is in force" },
  { variable: "CON11_LOG_WRITER_CONTROL_VERIFIED", met: "true", meaning: "the real store's control for the AI suggestion log writer is verified (T-SBX-03)" },
  { variable: "CON11_NFR_AI_12_APPROVED", met: "true", meaning: "the NFR-AI-12 approval is recorded" },
] as const;

/** Reads the connector's settings, or throws AssistantSettingsError naming what is wrong. */
export function readAssistantSettings(variables: AssistantVariables): AssistantSettings {
  const mode = modeOf(variables.CON11_MODE);
  if (mode === "sandbox") refuseSandboxUnlessRecorded(variables);

  const baseUrl = mode === "sandbox"
    ? httpsAddress("CON11_SANDBOX_URL", required(variables, "CON11_SANDBOX_URL", "sandbox needs the assistant's address"))
    : httpsAddress("CON11_SIMULATED_URL", variables.CON11_SIMULATED_URL ?? DEFAULT_SIMULATED_URL);

  return {
    mode,
    baseUrl,
    agentSchemaName: agentSchemaNameOf(variables.CON11_AGENT_SCHEMA_NAME),
    processingLocation: mode === "simulated" ? "Australia" : variables.CON11_PROCESSING_LOCATION,
    approvedDataClasses: SYS_009_APPROVED_DATA_CLASSES,
    attemptTimeoutMilliseconds: attemptTimeoutOf(variables.CON11_ATTEMPT_TIMEOUT_MS),
    questionBudgetMilliseconds: QUESTION_BUDGET_MILLISECONDS,
    retryLimit: RETRY_LIMIT,
    backOffMilliseconds: BACK_OFF_MILLISECONDS,
    jitterRatio: BACK_OFF_JITTER_RATIO,
    breakerFailureThreshold: BREAKER_FAILURE_THRESHOLD,
    breakerOpenMilliseconds: BREAKER_OPEN_MILLISECONDS,
    requestLimit: requestLimitOf(mode, variables.CON11_REQUEST_LIMIT),
    mockRunCredential: variables.CON11_MOCK_RUN_CREDENTIAL,
    minTlsVersion: "TLSv1.2",
    citationOrigins: mode === "simulated" ? SIMULATED_CITATION_ORIGINS : sandboxCitationOrigins(variables),
  };
}

function modeOf(value: string | undefined): "simulated" | "sandbox" {
  const requested = value ?? "simulated";
  if (requested === "live") {
    // F-002's guard gives the reason; it always refuses live in this build's environments.
    try {
      selectConnectorMode("simulation", "live");
    } catch (error) {
      throw new AssistantSettingsError(`CON11_MODE=live is refused. ${(error as Error).message}`);
    }
  }
  if (requested !== "simulated" && requested !== "sandbox") {
    throw new AssistantSettingsError("CON11_MODE must be simulated or sandbox.");
  }
  return requested;
}

/** Sandbox is refused while any condition is unmet; every unmet one is named (data-model §12). */
function refuseSandboxUnlessRecorded(variables: AssistantVariables): void {
  const unmet = SANDBOX_CONDITIONS.filter((condition) => variables[condition.variable] !== condition.met);
  if (unmet.length > 0) {
    const reasons = unmet.map((condition) => `${condition.variable} must be ${condition.met} (${condition.meaning})`);
    throw new AssistantSettingsError(`Sandbox mode is refused: ${reasons.join("; ")}.`);
  }
  // The run credential belongs to the mock; it must never travel to the real service (CF-19).
  if (variables.CON11_MOCK_RUN_CREDENTIAL !== undefined) {
    throw new AssistantSettingsError("Sandbox mode is refused: CON11_MOCK_RUN_CREDENTIAL is for the mock only and must not be set.");
  }
}

function required(variables: AssistantVariables, name: string, why: string): string {
  const value = variables[name];
  if (value === undefined || value === "") throw new AssistantSettingsError(`${name} is missing: ${why}.`);
  return value;
}

function httpsAddress(name: string, value: string): string {
  let address: URL;
  try {
    address = new URL(value);
  } catch {
    throw new AssistantSettingsError(`${name} is not an address.`);
  }
  if (address.protocol !== "https:") throw new AssistantSettingsError(`${name} must be an https address.`);
  return address.origin;
}

function agentSchemaNameOf(value: string | undefined): string {
  const name = value ?? DEFAULT_AGENT_SCHEMA_NAME;
  if (!AGENT_SCHEMA_NAME_PATTERN.test(name)) {
    throw new AssistantSettingsError("CON11_AGENT_SCHEMA_NAME must be letters, digits and underscores, up to 100.");
  }
  return name;
}

function attemptTimeoutOf(value: string | undefined): number {
  if (value === undefined) return DEFAULT_ATTEMPT_TIMEOUT_MILLISECONDS;
  const milliseconds = Number(value);
  const { lowest, highest } = ATTEMPT_TIMEOUT_RANGE;
  if (!Number.isInteger(milliseconds) || milliseconds < lowest || milliseconds > highest) {
    throw new AssistantSettingsError(`CON11_ATTEMPT_TIMEOUT_MS must be a whole number from ${lowest} to ${highest}.`);
  }
  return milliseconds;
}

/**
 * The configured request limit, per second. Simulated mode may use the simulation-only default; sandbox must be
 * given the vendor's published limit by a person (connector specification §6), so it has no default.
 */
function requestLimitOf(mode: "simulated" | "sandbox", value: string | undefined): TargetLimits["rateLimit"] {
  if (value === undefined) {
    if (mode === "simulated") return SIMULATION_ONLY_REQUEST_LIMIT;
    throw new AssistantSettingsError("CON11_REQUEST_LIMIT is missing: sandbox needs the vendor's published request limit, set by a person.");
  }
  const requests = Number(value);
  // F-002's per-user limiter halves the limit, so it must be at least 2.
  if (!Number.isInteger(requests) || requests < 2) {
    throw new AssistantSettingsError("CON11_REQUEST_LIMIT must be a whole number of requests per second, at least 2.");
  }
  return { requests, unit: "second" };
}

/**
 * In sandbox the three addresses are the simulation tenant's [Confirm]. One not set is left empty, so no citation
 * can match it and every answer citing that kind is withheld (fail closed).
 */
function sandboxCitationOrigins(variables: AssistantVariables): CitationOrigins {
  const originOf = (name: string): string => (variables[name] === undefined ? "" : httpsAddress(name, variables[name] as string));
  return {
    hubOrigin: originOf("CON11_HUB_ORIGIN"),
    recordStoreOrigin: originOf("CON11_RECORD_STORE_ORIGIN"),
    documentSiteOrigin: originOf("CON11_DOCUMENT_SITE_ORIGIN"),
  };
}
