// CON-07, the Excel workbooks connector: the factory (FR-038, NFR-INT-03; connector specification CON-07).
// This is the one place the connector's settings are read from the environment, the mode included. Everything else is the
// same code in simulated and sandbox mode; only the address differs (settings.ts refuses live).
import { readFileSync } from "node:fs";
import type { ConnectorEnvironment } from "../shared/types";
import { ExcelWorkbooksConnector } from "./connector";
import { buildWorkbooksSettings, type WorkbooksOptions, type WorkbooksSettings } from "./settings";

export type { WorkbooksPort } from "./port";
export type { ExcelWorkbooksConnector } from "./connector";

/** Builds the connector, or refuses with an explicit error (live mode, no Australian processing location, http). */
export function createExcelWorkbooksConnector(options: WorkbooksOptions): ExcelWorkbooksConnector {
  return new ExcelWorkbooksConnector(buildWorkbooksSettings(options));
}

/** A whole number read from a setting, or undefined when the setting is not given. */
function wholeNumberSetting(environment: Record<string, string | undefined>, name: string): number | undefined {
  const text = environment[name];
  if (text === undefined || text === "") return undefined;
  if (!/^\d+$/.test(text)) throw new Error(`${name} must be a whole number; it was "${text}".`);
  return Number(text);
}

/**
 * Reads the CON07_* settings: mode, addresses, processing location, CA certificate path and request limit. Missing
 * required values are refused by `buildWorkbooksSettings`.
 */
export function workbooksSettingsFromEnvironment(
  environment: Record<string, string | undefined>,
  connectorEnvironment: ConnectorEnvironment,
): WorkbooksSettings {
  const caPath = environment.CON07_SIMULATED_CA_PATH;
  const requestsPerSecond = wholeNumberSetting(environment, "CON07_REQUEST_LIMIT_PER_SECOND");
  return buildWorkbooksSettings({
    environment: connectorEnvironment,
    mode: environment.CON07_MODE ?? "",
    simulatedUrl: environment.CON07_SIMULATED_URL ?? "https://127.0.0.1:3450/v1.0",
    sandboxUrl: environment.CON07_SANDBOX_URL,
    processingLocation: environment.CON07_PROCESSING_LOCATION,
    caCertificatePem: caPath ? readFileSync(caPath, "utf8") : undefined,
    requestLimit: requestsPerSecond === undefined ? undefined : { requests: requestsPerSecond, unit: "second" },
  });
}
