// F-019 T029: reading the AI switch (FR-010, FR-018; data-model §4). The switch is the setting row `ai.enabled`,
// read as the signed-in user on every request and never kept, so a change applies to the next question. Only the
// JSON boolean `true` is on. A missing row, a value that is not a boolean, or the row held twice is off (fail closed),
// and the caller writes the payload-free diagnostic `ai_setting_missing`.
import type { UserRecordStore } from "../records/records-gateway";

export const AI_SWITCH_KEY = "ai.enabled";

/** The one store call the reader needs. */
export type SettingListStore = Pick<UserRecordStore, "listRecords">;

/** The switch row as stored, for a change: its id, version and value text. */
export interface AiSwitchRow {
  id: string;
  version: string;
  valueText: unknown;
  modifiedOn?: string;
}

export type AiSwitchRead =
  | { kind: "read"; enabled: boolean; missing: boolean; row?: AiSwitchRow }
  | { kind: "unavailable" };

/** The settings table has a handful of rows; one page holds them all. */
const SETTINGS_PAGE_SIZE = 100;

export async function readAiSwitch(store: SettingListStore): Promise<AiSwitchRead> {
  const listed = await store.listRecords("setting", { where: { key: AI_SWITCH_KEY }, fields: ["key", "value", "modifiedOn"], pageSize: SETTINGS_PAGE_SIZE });
  if (listed.status === "failure") return { kind: "unavailable" };
  const rows = listed.value.records.filter((record) => record.key === AI_SWITCH_KEY);
  // Two rows for one key are not resolved by picking one: the switch is off.
  if (rows.length !== 1) return { kind: "read", enabled: false, missing: true };
  const [record] = rows;
  const row: AiSwitchRow = { id: record.id, version: record.version, valueText: record.value, modifiedOn: typeof record.modifiedOn === "string" ? record.modifiedOn : undefined };
  const value = jsonValueOf(record.value);
  if (typeof value !== "boolean") return { kind: "read", enabled: false, missing: true, row };
  return { kind: "read", enabled: value, missing: false, row };
}

/** A setting value is JSON text; anything else reads as nothing. */
function jsonValueOf(text: unknown): unknown {
  if (typeof text !== "string") return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// The same shape as a request id the hub accepts; anything else is written as `invalid`, so no free text gets in.
const PLAIN_IDENTIFIER = /^[A-Za-z0-9_.:-]{1,64}$/;

/** The diagnostic line for a missing or invalid switch: the category and the request id, nothing else. */
export function aiSettingMissingLine(requestId: string): string {
  return JSON.stringify({ diagnostic: "ai_setting_missing", requestId: PLAIN_IDENTIFIER.test(requestId) ? requestId : "invalid" });
}
