// The access settings check (AM-08, research R-09; FR-009, FR-010, FR-012, FR-028). The seven srih_setting rows are
// "complete" only when all seven exist, each value fits contracts/access-settings.schema.json, every (scope, level)
// has exactly one owning-team group, every opinion field is hidden and some group maps to hub_administrator.
// Anything else is "unusable" and names every problem, so the hub fails closed (AM-10) and the repair route can say why.
// ajv is not a network module, so the layering rule (DEC-F006-18) allows it here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { loadTableSchema, mergedProperties } from "../canonical-model/schemas";
import { TABLE_NAMES } from "../canonical-model/types";
import { SENSITIVITY_LEVELS, type RoleId, type Sensitivity, type TeamScope } from "./vocabulary";

const SETTINGS_SCHEMA_PATH = join(__dirname, "../../specs/006-access-model/contracts/access-settings.schema.json");
const SETTINGS_SCHEMA_ID = "srih:access/settings";

/** The seven keys, in the order of the schema; problems are named in this order. */
export const ACCESS_SETTING_KEYS = [
  "identity.hubGroupRoles", "identity.hubGroupScopes", "identity.hubGroupClearances", "access.ringFencedScopes",
  "access.hiddenFields", "access.columnProfileRoles", "access.sensitivityLevels",
] as const;
export type AccessSettingKey = (typeof ACCESS_SETTING_KEYS)[number];

const TEAM_SCOPES: readonly TeamScope[] = ["network", "retail-facing"];

export interface HubGroupRole { groupId: string; roles: RoleId[] }
export interface HubGroupScope { groupId: string; scope: TeamScope }
export interface HubGroupClearance { groupId: string; scope: TeamScope; level: Sensitivity }

/** The seven rows, parsed and valid against access-settings.schema.json. */
export interface AccessSettings {
  "identity.hubGroupRoles": HubGroupRole[];
  "identity.hubGroupScopes": HubGroupScope[];
  "identity.hubGroupClearances": HubGroupClearance[];
  "access.ringFencedScopes": TeamScope[];
  "access.hiddenFields": string[];
  "access.columnProfileRoles": RoleId[];
  "access.sensitivityLevels": Sensitivity[];
}

export type SettingsProblem = "missing" | "invalid" | "owning-team-gap" | "opinion-field-not-hidden" | "no-administrator-mapping";

export type SettingsRead =
  | { kind: "complete"; settings: AccessSettings }
  | { kind: "unusable"; problems: { key: string; problem: SettingsProblem }[] };

let settingsValidator: Ajv2020 | undefined;

function validatorFor(key: AccessSettingKey) {
  if (!settingsValidator) {
    // strict is off because the schema carries the repository's own `x-data-class` annotation.
    settingsValidator = new Ajv2020({ strict: false, allErrors: true });
    addFormats(settingsValidator);
    settingsValidator.addSchema(JSON.parse(readFileSync(SETTINGS_SCHEMA_PATH, "utf8")));
  }
  const validate = settingsValidator.getSchema(`${SETTINGS_SCHEMA_ID}#/properties/${key}`);
  if (!validate) throw new Error(`access-settings.schema.json declares no ${key}`);
  return validate;
}

/** A canonical table name as a hidden-field prefix: `position-version` becomes `positionVersion`. */
function fieldPrefixOf(table: string): string {
  return table.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

/** The opinion fields, found once: the schema files do not change while the process runs, and every logged access asks. */
let opinionFields: readonly string[] | undefined;

/** Every field whose data class is `opinion` in packages/canonical-model, as `table.field` (FR-010). */
export function opinionFieldsOfCanonicalModel(): string[] {
  opinionFields ??= TABLE_NAMES.flatMap((table) => Object.entries(mergedProperties(loadTableSchema(table)))
    .filter(([, property]) => property["x-data-class"] === "opinion")
    .map(([field]) => `${fieldPrefixOf(table)}.${field}`));
  // A copy, so a caller that changes its list does not change the next caller's.
  return [...opinionFields];
}

/** FR-009: each (team scope, level) pair has exactly one owning-team group. */
function hasOwningTeamGap(clearances: readonly HubGroupClearance[]): boolean {
  return TEAM_SCOPES.some((scope) => SENSITIVITY_LEVELS.some((level) =>
    clearances.filter((entry) => entry.scope === scope && entry.level === level).length !== 1));
}

/** The rules JSON Schema cannot express (AM-08), checked once every row is valid. */
function crossRowProblems(settings: AccessSettings): { key: string; problem: SettingsProblem }[] {
  const problems: { key: string; problem: SettingsProblem }[] = [];
  if (!settings["identity.hubGroupRoles"].some((entry) => entry.roles.includes("hub_administrator"))) {
    problems.push({ key: "identity.hubGroupRoles", problem: "no-administrator-mapping" });
  }
  if (hasOwningTeamGap(settings["identity.hubGroupClearances"])) {
    problems.push({ key: "identity.hubGroupClearances", problem: "owning-team-gap" });
  }
  const hidden = settings["access.hiddenFields"];
  if (opinionFieldsOfCanonicalModel().some((field) => !hidden.includes(field))) {
    problems.push({ key: "access.hiddenFields", problem: "opinion-field-not-hidden" });
  }
  return problems;
}

/**
 * Checks the seven setting rows, keyed by setting key, each value already parsed from its JSON text.
 * Returns `complete` with the typed settings, or `unusable` naming every problem; it never throws for bad data.
 */
export function checkSettings(rows: Record<string, unknown>): SettingsRead {
  const problems: { key: string; problem: SettingsProblem }[] = [];
  for (const key of ACCESS_SETTING_KEYS) {
    if (!Object.hasOwn(rows, key) || rows[key] === undefined) problems.push({ key, problem: "missing" });
    else if (!validatorFor(key)(rows[key])) problems.push({ key, problem: "invalid" });
  }
  if (problems.length > 0) return { kind: "unusable", problems };

  const settings = rows as unknown as AccessSettings;
  const ruleProblems = crossRowProblems(settings);
  return ruleProblems.length > 0 ? { kind: "unusable", problems: ruleProblems } : { kind: "complete", settings };
}
