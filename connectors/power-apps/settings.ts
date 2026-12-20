// CON-20's settings (connector specification section 8). CON-20 makes no outbound call, so it has no address, limit or
// credential: only a mode, the Power App client ids a person has listed, and what the catalogue approves for SYS-024.
// No value belongs to a client. The catalogue is read each time, so a person's change to it is honoured on the next call.
import { CATALOGUE_PATH, readCatalogueEntry } from "../shared/catalogue-entry";
import type { ConnectorEnvironment, ConnectorMode } from "../shared/types";

export { CATALOGUE_PATH };
export const POWER_APPS_SYSTEM_ID = "SYS-024";

export interface PowerAppsSettings {
  mode: ConnectorMode;
  environment: ConnectorEnvironment;
  /** `CON20_POWER_APP_CLIENT_IDS`, parsed. Empty means no Power App is accepted. */
  powerAppClientIds: readonly string[];
}

export function simulatedPowerAppsSettings(overrides: Partial<PowerAppsSettings> = {}): PowerAppsSettings {
  return { mode: "simulated", environment: "simulation", powerAppClientIds: ["srih-sim-power-app"], ...overrides };
}

function modeOf(text: string | undefined): ConnectorMode {
  if (text === "simulated" || text === "sandbox" || text === "live") return text;
  throw new Error(`CON20_MODE must be simulated, sandbox or live; it was "${text ?? ""}".`);
}

/**
 * The settings from the `CON20_*` variables. The client id list is given already parsed, because the backend's caller rule
 * parses it once and both must read the same list (services/bff/src/auth/caller-application.ts).
 */
export function powerAppsSettingsFromVariables(
  variables: Record<string, string | undefined>, environment: ConnectorEnvironment, powerAppClientIds: readonly string[],
): PowerAppsSettings {
  return { mode: modeOf(variables.CON20_MODE), environment, powerAppClientIds };
}

/** What the catalogue holds for SYS-024, read now: no entry means no class and no location. */
export function powerAppsCatalogueEntry(cataloguePath: string = CATALOGUE_PATH) {
  return readCatalogueEntry(POWER_APPS_SYSTEM_ID, cataloguePath);
}
