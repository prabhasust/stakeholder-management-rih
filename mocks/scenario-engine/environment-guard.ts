// Environment guard (FR-017, FR-029, TM-02, TM-10): only environment mode `simulated` runs, and only on loopback addresses.
import { existsSync, readFileSync } from "node:fs";
import { assertMatchesContract } from "../shared/contract-loader";

export const SETTINGS_SCHEMA = "specs/043-scenario-engine-and-simulation/contracts/simulation-settings.schema.json";
// The plan names mocks/environments/sim-local.json; the agent's permission rules deny any `environments/` folder,
// so the file lives here. Moving it is one `git mv` and this one line (implementation-notes.md, deviation D-1).
export const DEFAULT_SETTINGS_PATH = "mocks/simulation-settings/sim-local.json";

const LOOPBACK_URL = /^http:\/\/(127\.0\.0\.1|\[::1\]):[0-9]{4,5}(\/[A-Za-z0-9/_.-]*)?$/;

export type DoorUrls = Record<string, string | string[] | null>;

export interface SimulationSettings {
  mockControlUrl: string;
  scenarioEnginePort: number;
  proxyPort: number;
  identityServiceMockUrl: string | null;
  directCallList: Array<{ service: string; targetUrl: string; reason: string }>;
  doors: DoorUrls;
  siemReadUrl: string | null;
  canaryListPath: string | null;
  outputFolder: string;
}

/** `environment_mode_refused` is the code a caller sees; `settings_refused` stops a part that would leave the machine. */
export class EnvironmentGuardError extends Error {
  public constructor(public readonly code: "environment_mode_refused" | "settings_refused", message: string) {
    super(message);
  }
}

/** Refuses `sandbox`, `live` and anything else; the timing mode has no bearing on it. */
export function assertSimulated(environmentMode: string, _timingMode?: string): asserts environmentMode is "simulated" {
  if (environmentMode === "simulated") return;
  throw new EnvironmentGuardError(
    "environment_mode_refused",
    `Environment mode ${environmentMode === "sandbox" || environmentMode === "live" ? environmentMode : "requested"} is not available: only simulated is accepted in this build.`,
  );
}

/** The message names the setting, never the address, so a bad value is not echoed into logs. */
export function assertLoopbackUrl(setting: string, url: string): void {
  if (!LOOPBACK_URL.test(url)) {
    throw new EnvironmentGuardError("settings_refused", `Setting ${setting} must be a loopback address (127.0.0.1 or [::1]).`);
  }
}

function urlsIn(settings: SimulationSettings): Array<[string, string]> {
  const named: Array<[string, string | null]> = [
    ["mockControlUrl", settings.mockControlUrl],
    ["identityServiceMockUrl", settings.identityServiceMockUrl],
    ["siemReadUrl", settings.siemReadUrl],
    ...settings.directCallList.map((entry, index): [string, string] => [`directCallList[${index}].targetUrl`, entry.targetUrl]),
  ];
  for (const [door, value] of Object.entries(settings.doors)) {
    for (const url of Array.isArray(value) ? value : [value]) named.push([`doors.${door}`, url]);
  }
  return named.filter((entry): entry is [string, string] => entry[1] !== null);
}

/** Loads the settings file; refuses it when it is malformed or names an address that is not loopback. */
export function loadSimulationSettings(path = DEFAULT_SETTINGS_PATH): SimulationSettings {
  if (!existsSync(path)) throw new EnvironmentGuardError("settings_refused", "The simulation settings file is missing.");
  const settings = JSON.parse(readFileSync(path, "utf8")) as SimulationSettings;
  // Address settings are checked first so the message can name the setting; the schema then checks the rest.
  for (const [setting, url] of urlsIn(settings)) assertLoopbackUrl(setting, url);
  try {
    assertMatchesContract(SETTINGS_SCHEMA, null, settings);
  } catch {
    throw new EnvironmentGuardError("settings_refused", "The simulation settings file does not match its contract.");
  }
  return settings;
}
