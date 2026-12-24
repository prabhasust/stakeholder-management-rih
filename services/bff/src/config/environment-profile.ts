// Environment profile loader (FR-005, FR-007, FR-009, FR-015, FR-034, NFR-ARC-10).
// Client values are settings, not code. A profile that breaks a rule stops the backend at start-up.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { selectConnectorMode } from "../../../../connectors/shared/mode";
import type { ConnectorEnvironment, ConnectorMode } from "../../../../connectors/shared/types";
import { NAVIGATION_ITEM_KEYS, type HubRoleId, type NavigationItemKey } from "../../../../packages/navigation-catalogue";
import {
  checkPickupSettings, PickupSettingsProblem, type DirectoryPickupSettings, type JobControlSettings,
} from "../directory-access/pickup-settings";

// Found from this file's own folder, so the backend starts from any working directory.
// Version 1.1.0 (F-010, ADR-F010-02) is F-004's 1.0.0 plus the group-to-role mapping and the shell settings.
const PROFILE_SCHEMA_PATH = resolve(__dirname, "../../../../specs/010-web-app-shell/contracts/environment-profile.schema.json");

export interface RateLimitSetting {
  requests: number;
  unit: "second" | "minute" | "hour";
}

/** A shell setting shown to people: its text and whether the client has set it yet. */
export interface ContentValue {
  value: string;
  status: "placeholder" | "client_value";
}

/** One hub group and the roles it grants. An empty list grants no role (the board-reader group). */
export interface HubGroupRolesEntry {
  groupId: string;
  roles: HubRoleId[];
}

/** The shell section of profile 1.1.0 (F-010 FR-002, FR-006, FR-022). */
export interface ShellSettings {
  appName: ContentValue;
  logo: { path: string; altText: ContentValue };
  help: { value: string; status: "placeholder" | "client_value" };
  supportContact: ContentValue;
  privacyNotice: ContentValue;
  acknowledgementOfCountry: ContentValue;
  navigation: Array<{ itemKey: NavigationItemKey; roles: HubRoleId[] }>;
  theme?: Partial<Record<"light" | "dark" | "contrast", Record<string, string>>>;
}

/** Shape of `contracts/environment-profile.schema.json`; field meanings are in data-model.md. */
export interface EnvironmentProfile {
  // 1.1.0 adds F-010's shell settings; 1.2.0 adds F-006's repair group on top of them; 1.3.0 adds F-009's pick-up.
  schemaVersion: "1.1.0" | "1.2.0" | "1.3.0" | "1.4.0" | "1.5.0";
  profileId: string;
  mode: ConnectorMode;
  environment: ConnectorEnvironment;
  identity: {
    tenantId: string;
    trustedIssuer: string;
    metadataUrl: string;
    webClientId: string;
    backendAudience: string;
    backendScope: string;
    hubGroupIds: string[];
    hubGroupRoles: HubGroupRolesEntry[];
    /** 1.5.0 (F-029): the client applications that are the hub's own. Required from 1.5.0; always holds `webClientId`. */
    hubClientIds?: string[];
    clockSkewSeconds: number;
    keyFetchTimeLimitSeconds: number;
    keyRefetchCooldownSeconds: number;
    /** The group that may repair unusable access settings (F-006 AM-16). Absent: repair mode is closed. */
    repairAdministratorGroupId?: string;
  };
  backend: { rateLimit: RateLimitSetting };
  signIn: { slowNoticeSeconds: number; timeLimitSeconds: number };
  session: { timeoutMinutes: number; timeoutValueStatus: "placeholder" | "client_policy" };
  directoryConnector: {
    graphBaseUrl: string;
    tokenUrl: string;
    clientId: string;
    credentialName: string;
    callTimeLimitSeconds: number;
    retryLimit: number;
    backOffSeconds: number;
    failurePeriodSeconds: number;
    pageSize: number;
    rateLimit: RateLimitSetting;
    processingLocation: "Australia";
    approvedDataClasses: string[];
  };
  simulatedDataMarker: boolean;
  shell: ShellSettings;
  /** 1.3.0 (F-009): optional in the schema; startBackend refuses to start without it (fail closed). */
  directoryPickup?: DirectoryPickupSettings;
  /** 1.3.0 (F-009): absent, the job-control relay routes are not registered. */
  jobControl?: JobControlSettings;
  /** 1.4.0 (F-050): backend only, never copied to the browser. One phrase per (ring fence, sensitivity) pair. */
  trustStrip?: { whoCanSee: Array<{ ringFence: string; sensitivity: string; phrase: ContentValue }> };
  /** 1.5.0 (F-029): absent means no approved assistants. */
  assistantInterface?: { approvedAssistants: Array<{ clientId: string; name: string }> };
}

/** What the loader needs from outside the profile file (F-009: F-008's support group, from the security settings). */
export interface ProfileLoadOptions {
  supportGroupId?: string;
  /** F-039's Power App client ids. They come from the environment, not the profile, so the start passes them in (F-029 D4). */
  powerAppClientIds?: readonly string[];
}

/** A refusal at start-up. The message names the setting and never holds a settings value. */
export class ProfileError extends Error {}

/** Settings that must name a real host outside this computer once the mode is sandbox or live. */
const URL_SETTINGS: ReadonlyArray<readonly ["identity" | "directoryConnector", string]> = [
  ["identity", "trustedIssuer"],
  ["identity", "metadataUrl"],
  ["directoryConnector", "tokenUrl"],
  ["directoryConnector", "graphBaseUrl"],
];

const LOOPBACK_HOST = /^https:\/\/(localhost|127\.\d{1,3}\.\d{1,3}\.\d{1,3}|\[::1\]|\[0:0:0:0:0:0:0:1\]|0\.0\.0\.0)([:/?#]|$)/i;

/** A missing or unreadable file gets a plain sentence, not a raw file-system error. */
function readJsonFile(path: string, what: string): unknown {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    throw new ProfileError(`The ${what} file could not be read. Check that it exists: ${path}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new ProfileError(`The ${what} file is not valid JSON: ${path}`);
  }
}

// Strict, so a misspelt schema keyword or format is an error and not silence. `strictTypes` and
// `strictRequired` are off for the same reason as in the contract test helper: the approved
// schemas put `required` inside `if/then`.
const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
addFormats(ajv);
const validateAgainstSchema = ajv.compile(readJsonFile(PROFILE_SCHEMA_PATH, "environment profile schema") as object);

/** Turns the first schema error into one plain sentence: the setting's path and the rule, no value. */
function describeSchemaProblem(): string {
  // The schema also refuses the word "scope" in a trustStrip phrase; say it in the fixed words of the loader's own rule.
  if (validateAgainstSchema.errors?.some((error) => error.keyword === "not" && error.instancePath.startsWith("/trustStrip/"))) return NAMES_A_SCOPE;
  const problem = validateAgainstSchema.errors?.[0];
  if (!problem) return "The environment profile is not valid.";
  const path = problem.instancePath.split("/").filter(Boolean);
  if (problem.keyword === "additionalProperties") {
    path.push(String(problem.params.additionalProperty));
    return `The environment profile has a setting it does not allow: ${path.join(".")}.`;
  }
  return `The environment profile setting ${path.join(".") || "(top level)"} is not valid: it ${problem.message}.`;
}

function refuseLoopbackHosts(profile: Record<string, any>): void { // eslint-disable-line @typescript-eslint/no-explicit-any -- checked before the schema has typed the value
  if (profile.mode !== "sandbox" && profile.mode !== "live") return;
  for (const [section, field] of URL_SETTINGS) {
    const value = profile[section]?.[field];
    if (typeof value === "string" && LOOPBACK_HOST.test(value)) {
      throw new ProfileError(
        `The setting ${field} must not point at this computer (localhost, 127.x.x.x, [::1] or 0.0.0.0) in ${profile.mode} mode.`,
      );
    }
  }
}

/** Each hub group must have exactly one `hubGroupRoles` entry, and no entry may name another group (T-07). */
function checkHubGroupRolesCoverage(profile: EnvironmentProfile): void {
  const { hubGroupIds, hubGroupRoles } = profile.identity;
  const named = hubGroupRoles.map((entry) => entry.groupId);
  const everyGroupOnce = hubGroupIds.every((id) => named.filter((groupId) => groupId === id).length === 1);
  const noOtherGroup = named.every((groupId) => hubGroupIds.includes(groupId));
  // The message names the setting only, never a group id.
  if (!everyGroupOnce || !noOtherGroup) {
    throw new ProfileError("The setting identity.hubGroupRoles must list each group in identity.hubGroupIds exactly once, and no other group.");
  }
}

/**
 * F-029: the hub's own clients must include the web client, and no approved assistant may be a hub client, a Power App
 * client or listed twice (a client in two roles would be treated as the more trusted one). The messages name the
 * setting only, never a client id.
 */
function checkClientLists(profile: EnvironmentProfile, options: ProfileLoadOptions): void {
  const { hubClientIds, webClientId } = profile.identity;
  if (hubClientIds !== undefined && !hubClientIds.includes(webClientId)) {
    throw new ProfileError("The setting identity.hubClientIds must include identity.webClientId.");
  }
  const approvedIds = (profile.assistantInterface?.approvedAssistants ?? []).map((assistant) => assistant.clientId);
  const twice = new Set(approvedIds).size !== approvedIds.length;
  const isAlsoOtherClient = approvedIds.some((id) => (hubClientIds ?? []).includes(id) || (options.powerAppClientIds ?? []).includes(id));
  if (twice || isAlsoOtherClient) {
    throw new ProfileError("The setting assistantInterface.approvedAssistants must list each client once, and no client that is a hub client or a Power App client.");
  }
}

/** The shell navigation rows must be the 20 catalogue items, once each, in catalogue order. */
function checkNavigationRows(profile: EnvironmentProfile): void {
  const keys = profile.shell.navigation.map((row) => row.itemKey);
  const isCatalogue = keys.length === NAVIGATION_ITEM_KEYS.length && keys.every((key, index) => key === NAVIGATION_ITEM_KEYS[index]);
  if (!isCatalogue) {
    throw new ProfileError("The setting shell.navigation must name each of the 20 navigation items exactly once, in catalogue order.");
  }
}

/** The words shown when no phrase is set for a record's (ring fence, sensitivity) pair (FR-017). */
export const WHO_CAN_SEE_FALLBACK = "Only people with access to these records can see this.";

const NAMES_A_SCOPE = "The setting trustStrip.whoCanSee must not name a scope.";
// The hyphenated codes are never ordinary words: refuse each as a whole token (a letter, digit or hyphen on either side
// means it is part of a longer word, so "networking" and "non-hub-wide" are judged on their own tokens).
const HYPHENATED_CODE = /(?<![A-Za-z0-9-])(network-and-retail-facing|retail-facing|hub-wide)(?![A-Za-z0-9-])/i;
// The bare code "network" is also an ordinary word, so it is refused in code form only: alone, quoted, or joined to a
// code character (ASSUMPTION in implementation-notes.md).
const BARE_CODE_ALONE = /^\W*network\W*$/i;
const BARE_CODE_JOINED = /["'`=:_/]network|network["'`=:_/]/i;
const SCOPE_WORD = /scope/i;

function phraseNamesAScope(phrase: string): boolean {
  return SCOPE_WORD.test(phrase) || HYPHENATED_CODE.test(phrase) || BARE_CODE_ALONE.test(phrase) || BARE_CODE_JOINED.test(phrase);
}

/** The trustStrip rules the schema cannot state: one row per pair, and no phrase that names a scope or a ring-fence code. */
function checkTrustStrip(profile: EnvironmentProfile): void {
  const rows = profile.trustStrip?.whoCanSee ?? [];
  const pairs = rows.map((row) => `${row.ringFence}/${row.sensitivity}`);
  if (new Set(pairs).size !== pairs.length) {
    throw new ProfileError("The setting trustStrip.whoCanSee must have at most one row for each ring fence and sensitivity.");
  }
  if (rows.some((row) => phraseNamesAScope(row.phrase.value))) throw new ProfileError(NAMES_A_SCOPE);
}

/** Looks up the phrase for a record's ring fence and sensitivity; any pair with no row gets the fixed fallback. */
export function whoCanSeeResolverOf(profile: EnvironmentProfile): (ringFence: string, sensitivity: string) => string {
  const rows = profile.trustStrip?.whoCanSee ?? [];
  return (ringFence, sensitivity) => rows.find((row) => row.ringFence === ringFence && row.sensitivity === sensitivity)?.phrase.value ?? WHO_CAN_SEE_FALLBACK;
}

/** F-009's pick-up rules (data-model §7), reported as a ProfileError like every other start-up refusal. */
function checkDirectoryPickupRules(profile: EnvironmentProfile, options: ProfileLoadOptions): void {
  try {
    checkPickupSettings(profile, { supportGroupId: options.supportGroupId });
  } catch (error) {
    if (error instanceof PickupSettingsProblem) throw new ProfileError(error.message);
    throw error;
  }
}

/** Checks a profile object and returns it typed; throws a ProfileError with a plain message. */
export function parseEnvironmentProfile(value: unknown, options: ProfileLoadOptions = {}): EnvironmentProfile {
  const raw = (value ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  refuseLoopbackHosts(raw);
  // Simulated mode makes the backend accept mock tokens, so a client environment must never run it (FR-007).
  if (raw.mode === "simulated" && raw.environment === "client") {
    throw new ProfileError("Simulated mode is not allowed in a client environment.");
  }
  if (!validateAgainstSchema(raw)) throw new ProfileError(describeSchemaProblem());

  const profile = raw as unknown as EnvironmentProfile;
  if (profile.signIn.timeLimitSeconds <= profile.signIn.slowNoticeSeconds) {
    throw new ProfileError("The setting signIn.timeLimitSeconds must be greater than signIn.slowNoticeSeconds.");
  }
  checkHubGroupRolesCoverage(profile);
  checkNavigationRows(profile);
  checkClientLists(profile, options);
  // A repair group the hub does not know would open repair mode to people outside the hub's own groups (F-006 AM-16).
  const { repairAdministratorGroupId, hubGroupIds } = profile.identity;
  if (repairAdministratorGroupId !== undefined && !hubGroupIds.includes(repairAdministratorGroupId)) {
    throw new ProfileError("The setting identity.repairAdministratorGroupId must be one of identity.hubGroupIds.");
  }
  checkDirectoryPickupRules(profile, options);
  checkTrustStrip(profile);
  // Shared guard from F-002: `live` is refused in every simulation environment and has no approved source yet.
  selectConnectorMode(profile.environment, profile.mode);
  return profile;
}

/** Reads a profile file and checks it. */
export function loadEnvironmentProfile(path: string, options: ProfileLoadOptions = {}): EnvironmentProfile {
  return parseEnvironmentProfile(readJsonFile(path, "environment profile"), options);
}
