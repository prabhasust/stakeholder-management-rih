// CON-03, the Outlook calendar connector: the factory (FR-017, FR-018, NFR-004; connector specification CON-03).
// This is the one place the connector's settings are read from the environment, the mode included. Everything else
// is the same code in simulated and sandbox mode; only the address differs (settings.ts refuses live).
import { readFileSync } from "node:fs";
import type { ConnectorEnvironment } from "../shared/types";
import { OutlookCalendarConnector } from "./outlook-calendar-connector";
import { buildOutlookCalendarSettings, type OutlookCalendarOptions, type OutlookCalendarSettings } from "./settings";

export type { CalendarPort } from "./port";
export type { OutlookCalendarConnector } from "./outlook-calendar-connector";

/** Builds the calendar connector, or refuses with an explicit error (live mode, no Australian processing location, http). */
export function createOutlookCalendarConnector(options: OutlookCalendarOptions): OutlookCalendarConnector {
  return new OutlookCalendarConnector(buildOutlookCalendarSettings(options));
}

/** A whole number read from a setting, or undefined when the setting is not given. */
function wholeNumberSetting(environment: Record<string, string | undefined>, name: string): number | undefined {
  const text = environment[name];
  if (text === undefined || text === "") return undefined;
  if (!/^\d+$/.test(text)) throw new Error(`${name} must be a whole number; it was "${text}".`);
  return Number(text);
}

/**
 * Reads the CON03_* settings: mode, addresses, processing location, CA certificate path, request limit, receiving
 * address, lookup time limit and subscription lifetime. Missing required values are refused by `buildOutlookCalendarSettings`.
 */
export function calendarSettingsFromEnvironment(
  environment: Record<string, string | undefined>,
  connectorEnvironment: ConnectorEnvironment,
): OutlookCalendarSettings {
  const caPath = environment.CON03_SIMULATED_CA_PATH;
  const requestsPerSecond = wholeNumberSetting(environment, "CON03_REQUEST_LIMIT_PER_SECOND");
  return buildOutlookCalendarSettings({
    environment: connectorEnvironment,
    mode: environment.CON03_MODE ?? "",
    simulatedUrl: environment.CON03_SIMULATED_URL ?? "https://127.0.0.1:3446/v1.0",
    sandboxUrl: environment.CON03_SANDBOX_URL,
    processingLocation: environment.CON03_PROCESSING_LOCATION,
    notificationAddress: environment.CON03_NOTIFICATION_ADDRESS ?? "",
    caCertificatePem: caPath ? readFileSync(caPath, "utf8") : undefined,
    requestLimit: requestsPerSecond === undefined ? undefined : { requests: requestsPerSecond, unit: "second" },
    lookupTimeLimitMilliseconds: wholeNumberSetting(environment, "CON03_LOOKUP_TIME_LIMIT_MILLISECONDS"),
    subscriptionLifetimeMinutes: wholeNumberSetting(environment, "CON03_SUBSCRIPTION_LIFETIME_MINUTES"),
  });
}
