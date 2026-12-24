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
export const CLIENT_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

/**
 * The ids in `CON20_POWER_APP_CLIENT_IDS`: comma-separated. An empty value gives no ids. A value with any entry that is
 * not a client id gives no ids at all, so a typo refuses every Power App call instead of allowing a wrong one.
 */
export function parsePowerAppClientIds(text: string | undefined): string[] {
  if (text === undefined || text.trim() === "") return [];
  const entries = text.split(",").map((entry) => entry.trim());
  return entries.every((entry) => CLIENT_ID.test(entry)) ? [...new Set(entries)] : [];
}

// F-029 (CR-F029-03, IFC-04): which kind of client a token was issued to, so an assistant client can reach the assistant
// interface and nothing else, and the hub's own clients never reach the interface. `callerApplicationOf` below is unchanged
// and still decides the Power App; this adds the other three classes beside it.
export type ClientClass = "hub" | "power-app" | "approved-assistant" | "unlisted" | "none";

export interface ClientClassLists {
  webClientId: string;
  /** `identity.hubClientIds` of a 1.5.0 profile. */
  hubClientIds: readonly string[];
  /** F-039's Power App client ids. */
  powerAppClientIds: readonly string[];
  /** `assistantInterface.approvedAssistants` of the profile, by client id. */
  approvedAssistantClientIds: readonly string[];
}

/** `none` is a token that names no client, or a name that is not shaped like a client id: it is never guessed at. */
export function clientClassOf(azp: string | undefined, lists: ClientClassLists): ClientClass {
  if (azp === undefined || !CLIENT_ID.test(azp)) return "none";
  if (lists.hubClientIds.includes(azp)) return "hub";
  // A Power App client is read as one only by F-039's own rule, so it is never taken for an assistant.
  if (callerApplicationOf(azp, { webClientId: lists.webClientId, powerAppClientIds: lists.powerAppClientIds }) === "power-app") return "power-app";
  return lists.approvedAssistantClientIds.includes(azp) ? "approved-assistant" : "unlisted";
}

/** What a refused client class is told, and the reason written to the log (the reason is never sent to the caller). */
export interface ClientClassRefusal {
  problem: "not_signed_in" | "not_allowed";
  reason: "token_client_missing" | "assistant_client_elsewhere" | "hub_client_on_interface";
}

/**
 * IFC-04. Outside the interface only the hub's own clients (and a Power App, which F-039's step judges next) may call.
 * On the interface an assistant client is let through to the approved-list check (IFC-06); the hub's clients never are.
 */
export function clientClassRefusal(clientClass: ClientClass, onInterface: boolean): ClientClassRefusal | undefined {
  if (clientClass === "none") return { problem: "not_signed_in", reason: "token_client_missing" };
  const isAssistantClient = clientClass === "approved-assistant" || clientClass === "unlisted";
  if (onInterface) return isAssistantClient ? undefined : { problem: "not_allowed", reason: "hub_client_on_interface" };
  return isAssistantClient ? { problem: "not_allowed", reason: "assistant_client_elsewhere" } : undefined;
}

export function callerApplicationOf(azp: string | undefined, settings: CallerApplicationSettings): CallerApplication {
  if (azp === undefined || azp === "") return "unknown";
  const isWeb = azp === settings.webClientId;
  const isPowerApp = settings.powerAppClientIds.includes(azp);
  // An id in both lists cannot be told apart: it is refused rather than guessed.
  if (isWeb === isPowerApp) return "unknown";
  return isWeb ? "web-app" : "power-app";
}
