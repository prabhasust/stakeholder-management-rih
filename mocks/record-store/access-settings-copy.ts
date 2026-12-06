// The records mock's own reading of the seeded access settings (F-006 data-model sections 5, 6 and 10; RS-09 and RS-10
// as changed; FR-009, FR-010, FR-026, SIM-MCK-16). A copy, not an import of packages/access-model or the BFF (R-16):
// the mock is a second, independent reading of section 6, so a test that compares the two can catch a mistake in
// either. Early warning only (NFR-INT-11): evidence for the access rule comes from the real store.
//
// The settings are read once from the records seed the mock serves (`srih_settings` rows), as role-rights-copy.ts
// reads `identity.hubGroupRoles`. A seed without a setting gives nothing: no scope, no clearance, no column profile.
import { existsSync, readFileSync } from "node:fs";
import { rolesOfGroups } from "./role-rights-copy";

export type TeamScope = "network" | "retail-facing";
export type Level = "general" | "sensitive" | "restricted";

/** One `identity.hubGroupClearances` entry: the owning team of one (scope, level) pair (data-model section 5). */
export interface OwningTeam {
  groupId: string;
  scope: TeamScope;
  level: Level;
}

/** What a user's groups give under the seeded settings (data-model section 6), without the roles. */
export interface SettingsAccess {
  scopes: TeamScope[];
  clearance: Partial<Record<TeamScope, Level>>;
  hubWideClearance: Level;
  holdsColumnProfile: boolean;
}

const RECORDS_SEED_PATH = "data/synthetic/seeds/sys-006.json";
const LEVEL_ORDER: readonly Level[] = ["general", "sensitive", "restricted"];
const TEAM_SCOPES: readonly TeamScope[] = ["network", "retail-facing"];
/** The lowest level: the hub-wide clearance of a user with no team scope (data-model section 6). */
const LOWEST_LEVEL: Level = "general";

let seededSettings: ReadonlyMap<string, unknown> | undefined;

/** Every seeded setting, by key, read once. A value that is not JSON (a plain text setting) is kept as text. */
function settings(): ReadonlyMap<string, unknown> {
  if (seededSettings) return seededSettings;
  const byKey = new Map<string, unknown>();
  if (existsSync(RECORDS_SEED_PATH)) {
    const seed = JSON.parse(readFileSync(RECORDS_SEED_PATH, "utf8")) as { records?: Array<{ mockSeedForm?: Record<string, unknown> }> };
    for (const record of seed.records ?? []) {
      const form = record.mockSeedForm;
      if (form?.["@srih.entitySet"] !== "srih_settings") continue;
      byKey.set(String(form.srih_key), parsedValue(String(form.srih_value)));
    }
  }
  seededSettings = byKey;
  return byKey;
}

function parsedValue(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function listSetting<T>(settingKey: string): T[] {
  const value = settings().get(settingKey);
  return Array.isArray(value) ? (value as T[]) : [];
}

const higherOf = (first: Level, second: Level): Level =>
  (LEVEL_ORDER.indexOf(second) > LEVEL_ORDER.indexOf(first) ? second : first);

/** The owning teams the seeded `identity.hubGroupClearances` names, one per (scope, level) pair. */
export function owningTeams(): OwningTeam[] {
  return listSetting<OwningTeam>("identity.hubGroupClearances").map((team) => ({ ...team }));
}

/** The group that owns records of one (scope, level) pair, or nothing when the settings name none. */
export function owningTeamGroupOf(scope: string, level: string): string | undefined {
  return owningTeams().find((team) => team.scope === scope && team.level === level)?.groupId;
}

/** The canonical fields the seeded `access.hiddenFields` names, such as `interaction.notes`. */
export function hiddenFields(): string[] {
  return [...listSetting<string>("access.hiddenFields")];
}

/** The roles the seeded `access.columnProfileRoles` names: a user holding one reads the hidden fields. */
export function columnProfileRoles(): string[] {
  return [...listSetting<string>("access.columnProfileRoles")];
}

// The highest level any of the user's groups gives for one scope, or nothing when no group gives one.
function clearanceFor(scope: TeamScope, groupIds: ReadonlySet<string>): Level | undefined {
  const levels = owningTeams().filter((team) => team.scope === scope && groupIds.has(team.groupId)).map((team) => team.level);
  return levels.length === 0 ? undefined : levels.reduce(higherOf);
}

/**
 * Data-model section 6, worked out by the mock: the team scopes the groups give through `identity.hubGroupScopes`,
 * the clearance per scope through `identity.hubGroupClearances`, the hub-wide clearance (the highest per-scope
 * clearance, `general` without one) and the column profile through `access.columnProfileRoles`.
 */
export function accessOfGroups(groupIds: readonly string[]): SettingsAccess {
  const held = new Set(groupIds);
  const scopeGroups = listSetting<{ groupId: string; scope: TeamScope }>("identity.hubGroupScopes").filter((entry) => held.has(entry.groupId));
  const clearance: Partial<Record<TeamScope, Level>> = {};
  for (const scope of TEAM_SCOPES) {
    const level = clearanceFor(scope, held);
    if (level !== undefined && scopeGroups.some((entry) => entry.scope === scope)) clearance[scope] = level;
  }
  // A scope with no clearance opens nothing (RS-09 needs both), so it is left out, as the generator leaves it out.
  const scopes = TEAM_SCOPES.filter((scope) => clearance[scope] !== undefined);
  const profileRoles = columnProfileRoles();
  return {
    scopes,
    clearance,
    hubWideClearance: Object.values(clearance).reduce<Level>(higherOf, LOWEST_LEVEL),
    holdsColumnProfile: rolesOfGroups(groupIds).some((role) => profileRoles.includes(role)),
  };
}
