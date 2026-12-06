// CON-02, the Outlook mail connector: the factory (FR-017, FR-018, NFR-004; connector specification CON-02).
// This is the one place the connector's settings are read from the environment, the mode included. Everything else
// is the same code in simulated and sandbox mode; only the address differs (settings.ts refuses live).
import { readFileSync } from "node:fs";
import type { ConnectorEnvironment } from "../shared/types";
import { OutlookMailConnector } from "./outlook-mail-connector";
import { buildOutlookMailSettings, type OutlookMailOptions, type OutlookMailSettings } from "./settings";

export type { MailPort } from "./port";
export type { OutlookMailConnector } from "./outlook-mail-connector";

/** Builds the mail connector, or refuses with an explicit error (live mode, no Australian processing location, http). */
export function createOutlookMailConnector(options: OutlookMailOptions): OutlookMailConnector {
  return new OutlookMailConnector(buildOutlookMailSettings(options));
}

/** A whole number read from a setting, or undefined when the setting is not given. */
function wholeNumberSetting(environment: Record<string, string | undefined>, name: string): number | undefined {
  const text = environment[name];
  if (text === undefined || text === "") return undefined;
  if (!/^\d+$/.test(text)) throw new Error(`${name} must be a whole number; it was "${text}".`);
  return Number(text);
}

/**
 * Reads the CON02_* settings: mode, addresses, processing location, CA certificate path, request limit and attachment
 * ceiling. Missing required values are refused by `buildOutlookMailSettings`.
 */
export function mailSettingsFromEnvironment(
  environment: Record<string, string | undefined>,
  connectorEnvironment: ConnectorEnvironment,
): OutlookMailSettings {
  const caPath = environment.CON02_SIMULATED_CA_PATH;
  const requestsPerSecond = wholeNumberSetting(environment, "CON02_REQUEST_LIMIT_PER_SECOND");
  return buildOutlookMailSettings({
    environment: connectorEnvironment,
    mode: environment.CON02_MODE ?? "",
    simulatedUrl: environment.CON02_SIMULATED_URL ?? "https://127.0.0.1:3445/v1.0",
    sandboxUrl: environment.CON02_SANDBOX_URL,
    processingLocation: environment.CON02_PROCESSING_LOCATION,
    caCertificatePem: caPath ? readFileSync(caPath, "utf8") : undefined,
    requestLimit: requestsPerSecond === undefined ? undefined : { requests: requestsPerSecond, unit: "second" },
    attachmentCeilingBytes: wholeNumberSetting(environment, "CON02_ATTACHMENT_CEILING_BYTES"),
  });
}
