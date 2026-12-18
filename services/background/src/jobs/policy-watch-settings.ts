// F-045 T014 (FR-001, FR-005, FR-013; DEC-F045-06): the policy watch read's five settings, read as one typed value.
// Fail closed: if any setting is missing or does not read within its limits, the answer is "not_set" naming those keys, and the
// job stores nothing. The job never fills in a default of its own.
import { checkedSettingValue, definitionOf, readStoredSetting, type SettingDefinition } from "../../../../packages/settings-catalogue";

export const POLICY_WATCH_SETTING_KEYS = [
  "policyWatch.readIntervalDays", "policyWatch.approvedSources", "policyWatch.itemScope", "policyWatch.itemSensitivity", "policyWatch.itemResponsiblePerson",
] as const;
type PolicyWatchKey = (typeof POLICY_WATCH_SETTING_KEYS)[number];

export type PolicyWatchSettings =
  | {
    status: "ready"; readIntervalDays: number; approvedSources: string[]; itemScope: string; itemSensitivity: string; itemResponsiblePerson: string;
  }
  | { status: "not_set"; missing: PolicyWatchKey[] };

/** Gives the stored text of a setting, or undefined when none is stored (F-034's store, behind the caller). */
export type SettingTextReader = (key: string) => Promise<string | undefined>;

/** F-034's list reader refuses an empty list, but "no approved source" is a valid choice here, so a list is read here. */
function readSourceList(definition: SettingDefinition, text: string): unknown {
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return undefined; }
  const allowed = definition.limits.allowed ?? [];
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === "string" && allowed.includes(item))) return undefined;
  return parsed;
}

/** The value of one setting when its text reads and passes the definition's limits; undefined otherwise. */
function validValueOf(key: PolicyWatchKey, text: string | undefined): unknown {
  const definition = definitionOf(key);
  if (definition === undefined || text === undefined) return undefined;
  let value: unknown;
  if (definition.kind === "list") {
    value = readSourceList(definition, text);
  } else {
    const read = readStoredSetting(definition, text);
    value = read.ok ? read.value : undefined;
  }
  if (value === undefined) return undefined;
  // The stored text may predate a limit (F-034 shows it anyway), but the job must not act on it.
  return checkedSettingValue(definition, value).ok ? value : undefined;
}

export async function readPolicyWatchSettings(readText: SettingTextReader): Promise<PolicyWatchSettings> {
  const values = new Map<PolicyWatchKey, unknown>();
  const missing: PolicyWatchKey[] = [];
  for (const key of POLICY_WATCH_SETTING_KEYS) {
    const value = validValueOf(key, await readText(key));
    if (value === undefined) missing.push(key);
    else values.set(key, value);
  }
  if (missing.length > 0) return { status: "not_set", missing };
  return {
    status: "ready",
    readIntervalDays: values.get("policyWatch.readIntervalDays") as number,
    approvedSources: values.get("policyWatch.approvedSources") as string[],
    itemScope: values.get("policyWatch.itemScope") as string,
    itemSensitivity: values.get("policyWatch.itemSensitivity") as string,
    itemResponsiblePerson: values.get("policyWatch.itemResponsiblePerson") as string,
  };
}
