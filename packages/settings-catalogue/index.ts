// F-034 FR-009, FR-012, FR-013 (data-model section 3; ADR-F034-03): the settings catalogue, one definition per non-access
// setting. A later feature adds a definition file under `definitions/` and one line here, or calls `registerSettingDefinition`
// (tests do); the admin area reads the definitions from the backend and needs no change of its own.
// The seven access settings of F-006 are never defined: this file refuses one, and a test fails if one is listed.
import { ACCESS_SETTING_KEYS } from "../access-model";
import type { SettingDefinition } from "./kinds";
import { DATA_QUALITY_DEFINITIONS } from "./definitions/data-quality";
import { LISTS_AND_AI_DEFINITIONS } from "./definitions/lists-and-ai";
import { MEASURE_TARGET_DEFINITIONS } from "./definitions/measure-targets";
import { NOTIFICATION_DEFINITIONS } from "./definitions/notifications";
import { POLICY_WATCH_DEFINITIONS } from "./definitions/policy-watch";
import { REVIEW_DEFINITIONS } from "./definitions/review";

export * from "./kinds";

const isAccessKey = (key: string): boolean => (ACCESS_SETTING_KEYS as readonly string[]).includes(key);

/** Every definition, in the order the admin area lists them. A later definition is added to the end. */
export const SETTING_DEFINITIONS: SettingDefinition[] = [
  ...REVIEW_DEFINITIONS, ...NOTIFICATION_DEFINITIONS, ...MEASURE_TARGET_DEFINITIONS, ...LISTS_AND_AI_DEFINITIONS,
  ...DATA_QUALITY_DEFINITIONS,
  ...POLICY_WATCH_DEFINITIONS,
];

export const definitionOf = (key: string): SettingDefinition | undefined => SETTING_DEFINITIONS.find((definition) => definition.key === key);

/** Adds a definition; returns the call that takes it away again. An access key, or a key already defined, is refused. */
export function registerSettingDefinition(definition: SettingDefinition): () => void {
  if (isAccessKey(definition.key)) throw new Error(`${definition.key} is an access setting, which the catalogue never defines.`);
  if (definitionOf(definition.key) !== undefined) throw new Error(`${definition.key} is already defined.`);
  SETTING_DEFINITIONS.push(definition);
  return () => {
    const at = SETTING_DEFINITIONS.indexOf(definition);
    if (at >= 0) SETTING_DEFINITIONS.splice(at, 1);
  };
}
