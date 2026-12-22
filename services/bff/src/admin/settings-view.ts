// F-034 FR-009, FR-012, FR-013 (data-model section 3; contract `SettingView`, `UnknownSettingView`, `SettingValueView`): how the
// stored setting rows become what the doors reply. Pure.
// - A key with a definition is `readable` with its value and version, or `cannot-be-read` with neither when its row is missing
//   or its text does not read for its kind.
// - A row whose key has no definition is `{key, state}` and nothing else.
// - An access setting is never listed, read or reported here (FR-013).
// - What cannot be read is returned as a list of key and reason, for one diagnostic each. The text of a row is never in it.
import { ACCESS_SETTING_KEYS } from "../../../../packages/access-model";
import { readStoredSetting, SETTING_DEFINITIONS, type SettingDefinition, type SettingValue } from "../../../../packages/settings-catalogue";

/** A setting row as the doors read it: the key, the stored text and the row's version. */
export interface StoredSettingRow { key: string; value: string; version: string }

export interface SettingView {
  key: string; name: string; description: string; kind: SettingDefinition["kind"]; unit: string; limits: SettingDefinition["limits"];
  fsDefault: SettingValue; change: "here" | "read-only"; readOnlyReason?: string; userMayMute?: boolean;
  state: "readable" | "cannot-be-read"; value?: SettingValue; version?: string; ownedBy: string;
}
export interface UnknownSettingView { key: string; state: "cannot-be-read" }

export type UnreadableReason = "no_row" | "not_readable" | "no_definition";
export interface UnreadableSetting { key: string; reason: UnreadableReason }

/**
 * Settings other features change on their own doors and screens (interaction types, relationship and risk settings). They
 * have no definition here, and are not "cannot be read": the list leaves them out. ASSUMPTION (T028): the data-model table
 * does not name them, and listing them as unreadable would report a healthy store for support every time.
 */
const OWN_SCREEN_KEYS: readonly string[] = ["interaction.types"];
const OWN_SCREEN_PREFIXES: readonly string[] = ["relationships.", "risks."];
const isOwnScreen = (key: string): boolean => OWN_SCREEN_KEYS.includes(key) || OWN_SCREEN_PREFIXES.some((prefix) => key.startsWith(prefix));

/** The two scale rows the CR-03 migration archives: once archived there is no row, which is not a fault. */
const ARCHIVED_BY_MIGRATION: readonly string[] = ["statusRating.scale", "sentiment.scale"];

const isAccessKey = (key: string): boolean => (ACCESS_SETTING_KEYS as readonly string[]).includes(key);

/**
 * Settings whose value is a hub user id. No door returns a user id that a usage mark also holds (F-034 FR-022), so these show
 * a plain notice in place of the value and the default. The job still reads the stored value; only the reply leaves it out.
 */
const USER_ID_KEYS: readonly string[] = ["policyWatch.itemResponsiblePerson"];
const USER_ID_NOT_SHOWN = "not shown";

/** One defined setting with its row (or none), and why it cannot be read when it cannot. */
export function settingViewOf(definition: SettingDefinition, row: StoredSettingRow | undefined): { view: SettingView; unreadable?: UnreadableSetting } {
  const { key, name, description, kind, unit, limits, change, readOnlyReason, userMayMute, ownedBy } = definition;
  const holdsUserId = USER_ID_KEYS.includes(key);
  const fsDefault = holdsUserId ? USER_ID_NOT_SHOWN : definition.fsDefault;
  const shared = {
    key, name, description, kind, unit, limits, fsDefault, change, ownedBy,
    ...(readOnlyReason === undefined ? {} : { readOnlyReason }), ...(userMayMute === undefined ? {} : { userMayMute }),
  };
  if (row === undefined) return { view: { ...shared, state: "cannot-be-read" }, unreadable: { key, reason: "no_row" } };
  const read = readStoredSetting(definition, row.value);
  if (!read.ok) return { view: { ...shared, state: "cannot-be-read" }, unreadable: { key, reason: "not_readable" } };
  return { view: { ...shared, state: "readable", value: holdsUserId ? USER_ID_NOT_SHOWN : read.value, version: row.version } };
}

/** The reply of `listAdminSettings`: every definition in catalogue order, then each row that has none. */
export function settingViewsOf(rows: readonly StoredSettingRow[]): { views: Array<SettingView | UnknownSettingView>; unreadable: UnreadableSetting[] } {
  const stored = new Map(rows.filter((row) => !isAccessKey(row.key)).map((row) => [row.key, row]));
  const views: Array<SettingView | UnknownSettingView> = [];
  const unreadable: UnreadableSetting[] = [];
  for (const definition of SETTING_DEFINITIONS) {
    const row = stored.get(definition.key);
    if (row === undefined && ARCHIVED_BY_MIGRATION.includes(definition.key)) continue;
    const { view, unreadable: problem } = settingViewOf(definition, row);
    views.push(view);
    if (problem) unreadable.push(problem);
  }
  const defined = new Set(SETTING_DEFINITIONS.map((definition) => definition.key));
  for (const row of stored.values()) {
    if (defined.has(row.key) || isOwnScreen(row.key)) continue;
    views.push({ key: row.key, state: "cannot-be-read" });
    unreadable.push({ key: row.key, reason: "no_definition" });
  }
  return { views, unreadable };
}

// The same shape as a request id the hub accepts; anything else is written as `invalid`, so no free text gets in.
const PLAIN_IDENTIFIER = /^[A-Za-z0-9_.:-]{1,100}$/;
const PLAIN_REQUEST_ID = /^[A-Za-z0-9_.:-]{1,64}$/;

/** The one diagnostic line for a setting that cannot be read: its key, the reason and the request id, and nothing else. */
export function settingUnreadableLine(problem: UnreadableSetting, requestId: string): string {
  return JSON.stringify({
    diagnostic: "setting_unreadable",
    key: PLAIN_IDENTIFIER.test(problem.key) ? problem.key : "invalid",
    reason: problem.reason,
    requestId: PLAIN_REQUEST_ID.test(requestId) ? requestId : "invalid",
  });
}
