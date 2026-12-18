// The seven access setting rows of the records seed (T030; FR-010, FR-012, FR-019; data-model.md section 5). The
// values are worked out from the directory's groups and the placement configuration, never typed in, and every row is
// marked as a placeholder until client compliance supplies the rules (FS O3, A-02, A-03). The rows are pack items of
// kind `setting`, so the seed routing sends them to SYS-006 (rule R10) like the other settings.
import type { AccessPlacementConfig } from "./directory/directory-checks";
import { FRAMEWORK_HIDDEN_FIELDS } from "./framework-items";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";
import { TABLE_NAMES } from "../../packages/canonical-model/types";
import type { MockSeed } from "./seed-access";
import type { Sensitivity } from "./types";

type TeamScope = "network" | "retail-facing";

/** The seven values, parsed, in the shape of contracts/access-settings.schema.json. */
export interface AccessSettingValues {
  "identity.hubGroupRoles": Array<{ groupId: string; roles: string[] }>;
  "identity.hubGroupScopes": Array<{ groupId: string; scope: TeamScope }>;
  "identity.hubGroupClearances": Array<{ groupId: string; scope: TeamScope; level: Sensitivity }>;
  "access.ringFencedScopes": TeamScope[];
  "access.hiddenFields": string[];
  "access.columnProfileRoles": string[];
  "access.sensitivityLevels": Sensitivity[];
}

export const ACCESS_SETTING_KEYS = [
  "identity.hubGroupRoles", "identity.hubGroupScopes", "identity.hubGroupClearances", "access.ringFencedScopes",
  "access.hiddenFields", "access.columnProfileRoles", "access.sensitivityLevels",
] as const satisfies ReadonlyArray<keyof AccessSettingValues>;

// Placeholders of data-model section 5 until client compliance decides (A-02 ring-fenced scope, Q3 column profile).
export const RING_FENCED_SCOPES: TeamScope[] = ["retail-facing"];
const COLUMN_PROFILE_ROLES = ["engager", "relationship_owner", "se_lead"];
const SENSITIVITY_LEVELS: Sensitivity[] = ["general", "sensitive", "restricted"];

const DESCRIPTIONS: Record<keyof AccessSettingValues, string> = {
  "identity.hubGroupRoles": "Which roles each hub group gives (FR-001, FR-032)",
  "identity.hubGroupScopes": "Which team scope each scope-team group gives (FR-008)",
  "identity.hubGroupClearances": "The owning team of each scope and level, which also gives that clearance (FR-009)",
  "access.ringFencedScopes": "The team scopes whose reads are logged (FR-016)",
  "access.hiddenFields": "Fields hidden from users without the column profile (FR-010)",
  "access.columnProfileRoles": "Roles that hold the column profile (FR-010)",
  "access.sensitivityLevels": "Sensitivity levels, lowest first (FS-ACC-04)",
};

/** A canonical table name as a field prefix: `position-version` becomes `positionVersion` (as the settings check). */
function fieldPrefixOf(table: string): string {
  return table.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

/** Every field whose data class is `opinion` in packages/canonical-model, as `table.field` (FR-010 "must include"). */
function opinionFields(): string[] {
  return TABLE_NAMES.flatMap((table) => Object.entries(mergedProperties(loadTableSchema(table)))
    .filter(([, property]) => property["x-data-class"] === "opinion")
    .map(([field]) => `${fieldPrefixOf(table)}.${field}`));
}

/** The seven values from the directory's group ids (group key to object id) and the placement configuration. */
export function createAccessSettingValues(groupIds: Readonly<Record<string, string>>, access: AccessPlacementConfig): AccessSettingValues {
  const idOf = (groupKey: string): string => {
    const id = groupIds[groupKey];
    if (!id) throw new Error(`access-settings-unknown-group ${groupKey}`);
    return id;
  };
  return {
    "identity.hubGroupRoles": Object.entries(access.personaRoles).map(([groupKey, roles]) => ({ groupId: idOf(groupKey), roles: [...roles] })),
    "identity.hubGroupScopes": access.scopeTeams.map((team) => ({ groupId: idOf(team.groupKey), scope: team.scope })),
    "identity.hubGroupClearances": access.owningTeams.map((team) => ({ groupId: idOf(team.groupKey), scope: team.scope, level: team.level })),
    "access.ringFencedScopes": [...RING_FENCED_SCOPES],
    // Every opinion field must be hidden (FR-010); F-013 hides one proving-table field too, so masking is proved (B7).
    "access.hiddenFields": [...opinionFields(), ...FRAMEWORK_HIDDEN_FIELDS],
    "access.columnProfileRoles": [...COLUMN_PROFILE_ROLES],
    "access.sensitivityLevels": [...SENSITIVITY_LEVELS],
  };
}

/** The seven rows as key, JSON value and description, each description marked as a placeholder. */
export function accessSettingRows(values: AccessSettingValues): Array<{ key: string; value: string; description: string }> {
  return ACCESS_SETTING_KEYS.map((key) => ({
    key,
    value: JSON.stringify(values[key]),
    description: `${DESCRIPTIONS[key]}. placeholder: true until client compliance supplies the rule (FS O3, A-02, A-03)`,
  }));
}

/** Reads the seven values back from a records seed. Throws, naming the key, if a row is missing. */
export function readSeededAccessSettings(recordsSeed: MockSeed): AccessSettingValues {
  return accessSettingsOfRows(recordsSeed.records);
}

/** Reads the seven values from any rows in the records-seed form (seed items or pack items). Throws, naming a missing key. */
export function accessSettingsOfRows(records: ReadonlyArray<{ mockSeedForm: Record<string, unknown> }>): AccessSettingValues {
  const rows = records.filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_settings");
  const valueOf = (key: string): unknown => {
    const row = rows.find((record) => record.mockSeedForm.srih_key === key);
    if (!row) throw new Error(`access-settings-missing ${key}`);
    return JSON.parse(String(row.mockSeedForm.srih_value));
  };
  return Object.fromEntries(ACCESS_SETTING_KEYS.map((key) => [key, valueOf(key)])) as unknown as AccessSettingValues;
}
