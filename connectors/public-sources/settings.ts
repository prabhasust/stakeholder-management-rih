// The settings of CON-15 and CON-16: mode, approved source list, address and processing location (FR-008, FR-014,
// FR-018, NFR-001; data-model section 7). Sources, addresses, mode and location are settings, not code (P16).
// Nothing here makes a call. Each check answers "may this be used at all?" so that a refusal comes before any
// request or any credential exists to be sent (ports contract, refusals 1 and 2).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorEnvironment } from "../shared/types";

export const SIMULATION_SETTINGS_PATH = "infra/profiles/proposed/public-sources.simulation.json";
const SETTINGS_SCHEMA_PATH = "specs/037-public-feeds-and-consultation/contracts/public-sources-settings.schema.json";

/** The only value of `processingLocation` that enables a source (FR-018). Free text such as "Australia (loopback)" does not. */
const REQUIRED_PROCESSING_LOCATION = "Australia";
/** The one host plain http may name: the loopback address of the two mocks (DEC-F037-09). */
const LOOPBACK_HOST = "127.0.0.1";

export type ConnectorId = "CON-15" | "CON-16";

export interface ApprovedSource {
  sourceId: string;
  baseAddress: string;
  processingLocation: string;
  /** Free text about where; never used to decide anything. */
  locationDescription?: string;
}

export interface ConnectorSettings {
  mode: "simulated" | "live";
  approvedSources: ApprovedSource[];
}

export interface PublicSourcesSettings {
  settingsVersion: "1.0.0";
  connectors: Record<ConnectorId, ConnectorSettings>;
}

let compiledSchema: ReturnType<Ajv2020["compile"]> | undefined;

function settingsSchema(): ReturnType<Ajv2020["compile"]> {
  if (compiledSchema) return compiledSchema;
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  compiledSchema = ajv.compile(JSON.parse(readFileSync(SETTINGS_SCHEMA_PATH, "utf8")) as object);
  return compiledSchema;
}

/**
 * Checks a value against the settings schema. Throws an Error that names each problem (the property and the rule),
 * never a value, so a bad file is refused with a message a person can act on.
 */
export function parsePublicSourcesSettings(value: unknown): PublicSourcesSettings {
  const validate = settingsSchema();
  if (validate(value)) return value as PublicSourcesSettings;
  const problems = (validate.errors ?? []).map((error) => {
    const added = typeof error.params.additionalProperty === "string" ? ` (${error.params.additionalProperty})` : "";
    return `${error.instancePath || "settings"} ${error.message}${added}`;
  });
  throw new Error(`The public sources settings are not valid: ${problems.join("; ")}`);
}

/** Reads and checks a settings file. Throws when the file is missing, is not JSON or fails the schema. */
export function readPublicSourcesSettings(path: string = SIMULATION_SETTINGS_PATH): PublicSourcesSettings {
  return parsePublicSourcesSettings(JSON.parse(readFileSync(path, "utf8")) as unknown);
}

// ---- mode ----

export type ModeDecision =
  | { enabled: true; mode: "simulated" }
  | { enabled: false; reason: string };

/**
 * Decides whether a requested mode may be used. Only `simulated` is enabled. `sandbox` is refused because no sandbox
 * exists for SYS-013 or SYS-023 (SIM-SBX-03). `live` is refused by F-002's rule in every environment of this product,
 * and no live connector is built here. Any other word is refused.
 */
export function decideMode(environment: ConnectorEnvironment, requestedMode: string): ModeDecision {
  if (requestedMode === "simulated") return { enabled: true, mode: "simulated" };
  if (requestedMode === "sandbox") {
    return { enabled: false, reason: "No sandbox exists for this backend (SIM-SBX-03), so sandbox mode is refused." };
  }
  if (requestedMode === "live") {
    try {
      selectConnectorMode(environment, "live");
    } catch (error) {
      return { enabled: false, reason: (error as Error).message };
    }
    return { enabled: false, reason: "Live mode is refused: no live connector is built for this backend." };
  }
  return { enabled: false, reason: `The mode "${requestedMode}" is not simulated or live.` };
}

// ---- approved sources, location and address ----

export type SourceCheck =
  | { ok: true; source: ApprovedSource; baseUrl: URL }
  | { ok: false; reason: "connector_disabled" | "source_not_approved"; detail: string };

/**
 * The address rule (DEC-F037-09). The address is parsed, not matched as text: `http://127.0.0.1:80@other.example/`
 * looks like loopback as text but its host is other.example and 127.0.0.1 is only a user name. Returns the parsed
 * address, or the reason it is refused.
 */
function parseBaseAddress(address: string): { baseUrl: URL } | { problem: string } {
  let baseUrl: URL;
  try {
    baseUrl = new URL(address);
  } catch {
    return { problem: "the address is not a URL" };
  }
  if (baseUrl.username !== "" || baseUrl.password !== "") return { problem: "the address carries a user name or password" };
  if (baseUrl.protocol === "https:") return { baseUrl };
  if (baseUrl.protocol === "http:" && baseUrl.hostname === LOOPBACK_HOST) return { baseUrl };
  return { problem: `plain http is allowed only for ${LOOPBACK_HOST}` };
}

/**
 * Finds the source on the approved list and checks that it may be used: location exactly `Australia` and an address
 * that passes the rule. A source that is not listed is `source_not_approved`; a listed source that fails a check is
 * `connector_disabled` (FR-008, FR-014, FR-018).
 */
export function checkSource(approvedSources: readonly ApprovedSource[], sourceId: string): SourceCheck {
  const source = approvedSources.find((candidate) => candidate.sourceId === sourceId);
  if (!source) return { ok: false, reason: "source_not_approved", detail: "The source is not on the approved list." };
  if (source.processingLocation !== REQUIRED_PROCESSING_LOCATION) {
    return { ok: false, reason: "connector_disabled", detail: `The source's processing location is not exactly ${REQUIRED_PROCESSING_LOCATION}.` };
  }
  const address = parseBaseAddress(source.baseAddress);
  if ("problem" in address) return { ok: false, reason: "connector_disabled", detail: address.problem };
  return { ok: true, source, baseUrl: address.baseUrl };
}
