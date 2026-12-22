// CON-04, the Teams connector (F-032): sends one content-free notification to one hub user (FR-018, FR-019).
// The factory builds the settings, which refuse live mode, a non-Australian location and plain http. This file is the one place
// the CON04_* settings, the mode included, are read from the environment (T068). The connector never imports from `mocks/`.
import { readFileSync } from "node:fs";
import type { ConnectorEnvironment } from "../shared/types";
import { TeamsConnector } from "./teams-connector";
import { buildTeamsSettings, type TeamsOptions, type TeamsSettings } from "./settings";

export type { TeamsNotificationPort } from "./port";
export type { TeamsConnector } from "./teams-connector";

/** Builds the Teams connector, or refuses with an explicit error (live mode, no Australian processing location, http). */
export function createTeamsConnector(options: TeamsOptions): TeamsConnector {
  return new TeamsConnector(buildTeamsSettings(options));
}

/** What the environment cannot hold: the service token (read at each call, never kept) and the hub-user list. */
export type TeamsRuntimeParts = Pick<TeamsOptions, "serviceToken" | "isHubUser" | "onDiagnostic">;

/**
 * Reads the CON04_* settings: CON04_MODE (simulated by default; live is refused), CON04_BASE_URL (the one address; sandbox needs it),
 * CON04_LIST_LINK, CON04_TARGET_LOCATION (must be Australia) and CON04_SIMULATED_CA_PATH. Switching to sandbox changes the mode
 * and the address only; no package changes and no credential is read here.
 */
export function teamsSettingsFromEnvironment(
  environment: Record<string, string | undefined>,
  connectorEnvironment: ConnectorEnvironment,
  parts: TeamsRuntimeParts,
): TeamsSettings {
  const caPath = environment.CON04_SIMULATED_CA_PATH;
  return buildTeamsSettings({
    environment: connectorEnvironment,
    mode: environment.CON04_MODE || "simulated",
    simulatedUrl: environment.CON04_BASE_URL || "https://127.0.0.1:3458/v1.0",
    sandboxUrl: environment.CON04_BASE_URL,
    processingLocation: environment.CON04_TARGET_LOCATION,
    caCertificatePem: caPath ? readFileSync(caPath, "utf8") : undefined,
    listLink: environment.CON04_LIST_LINK ?? "",
    ...parts,
  });
}
