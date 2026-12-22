// The CON-18 mode settings (data-model section 8; pattern of connectors/assistant/settings.ts). CON-18 is the other
// assistant that asks the hub questions through the interface. The settings are read once, when the backend starts.
// Simulated is the default and needs nothing. Sandbox is refused until a person has recorded every condition, and each
// unmet one is named. Live is also refused unless the environment is a client's and the certification is recorded, and
// F-002's guard then still refuses it, as it does for CON-11. A processing location outside Australia is refused in every
// mode. A refusal names the setting and never prints a value (NFR-SEC-L01). Nothing here can be changed by a request.
import { selectConnectorMode } from "../../../../connectors/shared/mode";
import type { EnvironmentProfile } from "../config/environment-profile";

/** The variables read. Any other variable is ignored. */
export type InterfaceVariables = Partial<Record<string, string | undefined>>;

export type InterfaceMode = "simulated" | "sandbox" | "live";
export type InterfaceEnvironmentKind = "simulation" | "client";

export interface InterfaceSettings {
  mode: InterfaceMode;
  environmentKind: InterfaceEnvironmentKind;
  /** The location the other assistant is recorded as processing in. Simulated mode is fixed to the developer machine. */
  processingLocation: string;
}

/** A setting the backend cannot start with. The message names the variable and never a value. */
export class InterfaceSettingsError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "InterfaceSettingsError";
  }
}

const SIMULATED_LOCATION = "Australia (developer workstation or build pipeline)";
const AUSTRALIA = "Australia";

/** What a person records before sandbox may be used, each with the value that meets it and what it means. */
const SANDBOX_CONDITIONS = [
  { variable: "CON18_PROCESSING_LOCATION", met: AUSTRALIA, meaning: "the other assistant's processing location is recorded as Australia" },
  { variable: "CON18_APPROVAL_NFR_INT_02", met: "recorded", meaning: "the NFR-INT-02 approval is recorded" },
  { variable: "CON18_APPROVAL_NFR_AI_11", met: "recorded", meaning: "the NFR-AI-11 approval is recorded" },
  { variable: "CON18_APPROVAL_NFR_AI_12", met: "recorded", meaning: "the NFR-AI-12 approval is recorded" },
  { variable: "CON18_E09_REVIEW", met: "recorded", meaning: "the E09 review (MS-29) is recorded" },
  { variable: "CON18_KEEPING_DECISION", met: "recorded", meaning: "the compliance owner's decision on what the other assistant keeps is recorded" },
  { variable: "CON18_SPEND_CAP_IN_FORCE", met: "true", meaning: "an AI spend cap is in force" },
] as const;

/** Live needs one more, and a client's environment. */
const LIVE_CONDITION = { variable: "CON18_CERTIFICATION", met: "recorded", meaning: "the named person's certification against the connector checklist is recorded" } as const;

/** Reads the settings, or throws InterfaceSettingsError naming what is wrong. */
export function readInterfaceSettings(variables: InterfaceVariables): InterfaceSettings {
  const mode = modeOf(variables.CON18_MODE);
  const environmentKind = environmentKindOf(variables.CON18_ENVIRONMENT_KIND);
  refuseLocationOutsideAustralia(variables.CON18_PROCESSING_LOCATION);
  if (mode === "sandbox") refuseUnlessRecorded(variables, SANDBOX_CONDITIONS, "Sandbox mode");
  if (mode === "live") refuseLive(variables, environmentKind);
  return { mode, environmentKind, processingLocation: mode === "simulated" ? SIMULATED_LOCATION : AUSTRALIA };
}

function modeOf(value: string | undefined): InterfaceMode {
  const requested = value ?? "simulated";
  if (requested !== "simulated" && requested !== "sandbox" && requested !== "live") {
    throw new InterfaceSettingsError("CON18_MODE must be simulated, sandbox or live.");
  }
  return requested;
}

function environmentKindOf(value: string | undefined): InterfaceEnvironmentKind {
  const requested = value ?? "simulation";
  if (requested !== "simulation" && requested !== "client") throw new InterfaceSettingsError("CON18_ENVIRONMENT_KIND must be simulation or client.");
  return requested;
}

/** In every mode: a location that is set must be Australia (or the simulated machine's own words). An empty one is not set. */
function refuseLocationOutsideAustralia(location: string | undefined): void {
  if (location === undefined || location === "") return;
  if (location !== AUSTRALIA && location !== SIMULATED_LOCATION) {
    throw new InterfaceSettingsError("CON18_PROCESSING_LOCATION must be Australia: the other assistant may not process outside Australia.");
  }
}

function refuseUnlessRecorded(variables: InterfaceVariables, conditions: ReadonlyArray<{ variable: string; met: string; meaning: string }>, what: string): void {
  const unmet = conditions.filter((condition) => variables[condition.variable] !== condition.met);
  if (unmet.length === 0) return;
  const reasons = unmet.map((condition) => `${condition.variable} must be ${condition.met} (${condition.meaning})`);
  throw new InterfaceSettingsError(`${what} is refused: ${reasons.join("; ")}.`);
}

/** Live: a client's environment, every sandbox condition, the certification, and then F-002's own guard. */
function refuseLive(variables: InterfaceVariables, environmentKind: InterfaceEnvironmentKind): void {
  if (environmentKind !== "client") {
    throw new InterfaceSettingsError("Live mode is refused: CON18_ENVIRONMENT_KIND must be client. Live exists only in a client's environment.");
  }
  refuseUnlessRecorded(variables, [...SANDBOX_CONDITIONS, LIVE_CONDITION], "Live mode");
  try {
    selectConnectorMode("client", "live", { namedAuthority: "recorded", approvalRecord: "recorded" });
  } catch (error) {
    throw new InterfaceSettingsError(`CON18_MODE=live is refused. ${(error as Error).message}`);
  }
}

/**
 * The assistants a person has approved, read from the environment profile when the backend starts (FR-010). Never read from a
 * request or from the identity mock, so only a reviewed change and a restart can change it. A profile before 1.5.0 has none,
 * so every assistant is refused (fail closed).
 */
export function approvedAssistantsOf(profile: Pick<EnvironmentProfile, "assistantInterface">): ReadonlyArray<{ clientId: string; name: string }> {
  return (profile.assistantInterface?.approvedAssistants ?? []).map((assistant) => ({ ...assistant }));
}
