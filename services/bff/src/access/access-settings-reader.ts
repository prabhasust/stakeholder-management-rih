// Reads the seven access setting rows for one request (FR-012, FR-028, FR-032; contracts/access-model-port.md
// section 3, IA-12). One list call on the setting table as the signed-in user, never cached: a settings change
// applies to the next request. The rows are checked by packages/access-model (checkSettings), which fails closed.
import { ACCESS_SETTING_KEYS, checkSettings, type SettingsRead } from "../../../../packages/access-model";
import type { UserRecordStore } from "../records/records-gateway";

/** The one store operation the reader needs, already bound to the signed-in user. */
export type SettingsListStore = Pick<UserRecordStore, "listRecords">;

/** One access setting row as stored: its id and version (for If-Match), its key and its JSON value text. */
export interface AccessSettingRow {
  id: string;
  version: string;
  key: string;
  valueText: unknown;
}

export interface AccessSettingsReader {
  read(store: SettingsListStore): Promise<SettingsRead | { kind: "store-unavailable" }>;
}

/** The store's page limit. The setting table holds a handful of rows, so one page is all of them. */
const PAGE_SIZE = 100;

/** The seven access rows of the setting table (other settings are left out), or undefined when the store failed. */
export async function readAccessSettingRows(store: SettingsListStore): Promise<AccessSettingRow[] | undefined> {
  const result = await store.listRecords("setting", { fields: ["key", "value"], pageSize: PAGE_SIZE });
  if (result.status === "failure") return undefined;
  return result.value.records
    .filter((record) => (ACCESS_SETTING_KEYS as readonly string[]).includes(String(record.key)))
    .map((record) => ({ id: record.id, version: record.version, key: String(record.key), valueText: record.value }));
}

/** The settings the rows hold, checked. A key held twice is not resolved by picking one: it makes them unusable. */
export function settingsReadOfRows(rows: readonly AccessSettingRow[]): SettingsRead {
  const values: Record<string, unknown> = {};
  for (const row of rows) values[row.key] = Object.hasOwn(values, row.key) ? null : parsedValue(row.valueText);
  return checkSettings(values);
}

export function createAccessSettingsReader(): AccessSettingsReader {
  return {
    async read(store) {
      const rows = await readAccessSettingRows(store);
      return rows === undefined ? { kind: "store-unavailable" } : settingsReadOfRows(rows);
    },
  };
}

/** A setting value is JSON text. Text that is not JSON becomes null, which the schema check reports as invalid. */
export function parsedValue(text: unknown): unknown {
  if (typeof text !== "string") return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
