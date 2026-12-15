// F-034 FR-026 (decision under DLG-001, pr feedback 1): the `srih_interactiontypes` rows are the one source of truth for the
// interaction types, and F-016's setting `interaction.types` is kept in step with them so F-016's doors, which read the
// setting, see a type the moment F-034 adds, renames, retires or reinstates it. This is the rows-to-setting half; the
// setting-to-rows half is in api/interaction-type-write-through.ts, for a change made at F-016's setting door.
// The setting write is a change like any other: logged before it is made, with its old and new text (CR-05).
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { INTERACTION_TYPES_KEY } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "./register-reads";
import type { ReferenceValue } from "./reference-values";

interface TypeEntry { code: string; name: string; internalOnly: boolean; active: boolean }

/** The stored list with the one type put in its place (or added last); undefined when the stored text is not a list. */
function listWith(text: unknown, type: TypeEntry): TypeEntry[] | undefined {
  if (typeof text !== "string") return undefined;
  let stored: unknown;
  try { stored = JSON.parse(text); } catch { return undefined; }
  if (!Array.isArray(stored)) return undefined;
  const list = stored as Array<Record<string, unknown>>;
  const found = list.some((entry) => entry?.code === type.code);
  return (found ? list.map((entry) => (entry?.code === type.code ? { ...entry, ...type } : entry)) : [...list, type]) as TypeEntry[];
}

/**
 * Puts one interaction type row into the setting. No setting row, or a text that is not a list, leaves F-016 on its defaults
 * as before, so nothing is written. A failure is the store's, to be told as the write door tells it.
 */
export async function mirrorTypeToSetting(reader: RegisterReader, value: ReferenceValue): Promise<ConnectorFailureResult | undefined> {
  if (value.code === undefined) return undefined;
  const read = await reader.listAll("setting", { where: { key: INTERACTION_TYPES_KEY }, fields: ["key", "value"] });
  if (!read.ok) return read.failure;
  const row = read.value.rows[0];
  const next = listWith(row?.value, { code: value.code, name: value.name, internalOnly: value.internalOnly === true, active: value.active });
  if (row === undefined || next === undefined) return undefined;
  const newText = JSON.stringify(next);
  if (newText === row.value) return undefined;
  const written = await withChangeLogged(reader.request, {
    operation: "changeReferenceValue", action: "edit", storeTable: storeTableOf("setting"), id: row.id, settingKey: INTERACTION_TYPES_KEY,
    oldValue: String(row.value), newValue: newText,
    call: () => reader.request.store.updateRecord("setting", row.id, row.version, { value: newText }),
  });
  return written.status === "success" ? undefined : written;
}
