// CON-06, the OneNote notes connector: the factory (FR-038, NFR-INT-03; connector specification CON-06).
// This is the one place the connector's settings are read from the environment, the mode included. Everything else is the
// same code in simulated and sandbox mode; only the address differs (settings.ts refuses live).
import { readFileSync } from "node:fs";
import type { ConnectorEnvironment } from "../shared/types";
import { OnenoteNotesConnector } from "./connector";
import { buildNotesSettings, type NotesOptions, type NotesSettings } from "./settings";

export type { NotesPort } from "./port";
export type { OnenoteNotesConnector } from "./connector";

/** Builds the connector, or refuses with an explicit error (live mode, no Australian processing location, http). */
export function createOnenoteNotesConnector(options: NotesOptions): OnenoteNotesConnector {
  return new OnenoteNotesConnector(buildNotesSettings(options));
}

/** A whole number read from a setting, or undefined when the setting is not given. */
function wholeNumberSetting(environment: Record<string, string | undefined>, name: string): number | undefined {
  const text = environment[name];
  if (text === undefined || text === "") return undefined;
  if (!/^\d+$/.test(text)) throw new Error(`${name} must be a whole number; it was "${text}".`);
  return Number(text);
}

/**
 * Reads the CON06_* settings: mode, addresses, processing location, CA certificate path, request limit and page
 * ceiling. Missing required values are refused by `buildNotesSettings`.
 */
export function notesSettingsFromEnvironment(
  environment: Record<string, string | undefined>,
  connectorEnvironment: ConnectorEnvironment,
): NotesSettings {
  const caPath = environment.CON06_SIMULATED_CA_PATH;
  const requestsPerSecond = wholeNumberSetting(environment, "CON06_REQUEST_LIMIT_PER_SECOND");
  return buildNotesSettings({
    environment: connectorEnvironment,
    mode: environment.CON06_MODE ?? "",
    simulatedUrl: environment.CON06_SIMULATED_URL ?? "https://127.0.0.1:3449/v1.0",
    sandboxUrl: environment.CON06_SANDBOX_URL,
    processingLocation: environment.CON06_PROCESSING_LOCATION,
    caCertificatePem: caPath ? readFileSync(caPath, "utf8") : undefined,
    requestLimit: requestsPerSecond === undefined ? undefined : { requests: requestsPerSecond, unit: "second" },
    pageCeilingBytes: wholeNumberSetting(environment, "CON06_PAGE_CEILING_BYTES"),
  });
}
