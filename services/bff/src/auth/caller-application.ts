// F-039 (CR-F039-03, ADR-F039-03, NFR-SEC-A12, NFR-SEC-L01): which client application a verified token was issued to.
// The web app and a Power App each sign users in with their own client, and a token's `azp` names it. The two never share
// a door: the web app's token is refused on an app action, and a Power App's token is refused everywhere else.
// Anything not recognised is `unknown`, and `unknown` is refused on every route (P7, fail closed).

export type CallerApplication = "web-app" | "power-app" | "unknown";

export interface CallerApplicationSettings {
  /** The web app's client id, from the environment profile. */
  webClientId: string;
  /** The Power App client ids a person has listed. An empty list means no Power App is accepted. */
  powerAppClientIds: readonly string[];
}

/** A client id as the identity provider writes it: letters, digits and a few separators, at most 100 characters. */
const CLIENT_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

/**
 * The ids in `CON20_POWER_APP_CLIENT_IDS`: comma-separated. An empty value gives no ids. A value with any entry that is
 * not a client id gives no ids at all, so a typo refuses every Power App call instead of allowing a wrong one.
 */
export function parsePowerAppClientIds(text: string | undefined): string[] {
  if (text === undefined || text.trim() === "") return [];
  const entries = text.split(",").map((entry) => entry.trim());
  return entries.every((entry) => CLIENT_ID.test(entry)) ? [...new Set(entries)] : [];
}

export function callerApplicationOf(azp: string | undefined, settings: CallerApplicationSettings): CallerApplication {
  if (azp === undefined || azp === "") return "unknown";
  const isWeb = azp === settings.webClientId;
  const isPowerApp = settings.powerAppClientIds.includes(azp);
  // An id in both lists cannot be told apart: it is refused rather than guessed.
  if (isWeb === isPowerApp) return "unknown";
  return isWeb ? "web-app" : "power-app";
}
