// F-034 CR-15 (D-15; data-model.md section 1.2): the current name of a code or lookup a record holds, and whether it is retired,
// so a record page can show "Informal talk (Retired)" instead of the stored code after an administrator renames or retires it.
//   interaction.interactionType  -> the interaction-type row with that code
//   interaction.sentiment        -> the rating-value row of the sentiment scale with that code
//   issue.category               -> the category row with that id
// Rules:
//   - an entry is made only for a field that was asked for and is not masked, so a masked field's name cannot leak;
//   - the reference rows are read as the signed-in user (`configuration` view), at most once for each kind of lookup, so one
//     page makes at most three reads however many records it holds (D-34-01);
//   - a failed read leaves that lookup's entries out and the record is still returned (D-15 item 2). Without an entry the
//     screen shows the stored value, as before.
import type { RecordFields } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import type { AccessRequest } from "../access/access-request";

/** The store as these reads need it: the signed-in user's list read. */
export type ReferenceStore = Pick<AccessRequest["store"], "listRecords">;

export interface ReferenceName {
  name: string;
  retired: boolean;
}

/** Contract RecordView.referenceNames: at most these three properties. */
export interface ReferenceNames {
  interactionType?: ReferenceName;
  sentiment?: ReferenceName;
  category?: ReferenceName;
}

type NameOf = (value: string) => ReferenceName | undefined;

/** One lookup read: the names by key, or undefined when the read failed. */
async function readNames(store: ReferenceStore, table: TableName, query: Parameters<ReferenceStore["listRecords"]>[1], keyField: string): Promise<NameOf | undefined> {
  const read = await store.listRecords(table, query);
  if (read.status !== "success") return undefined;
  const byKey = new Map<string, ReferenceName>();
  for (const row of read.value.records) {
    const key = keyField === "id" ? row.id : row[keyField];
    if (typeof key === "string" && typeof row.name === "string") byKey.set(key, { name: row.name, retired: row.active === false });
  }
  return (value) => byKey.get(value);
}

const stringsOf = (rows: readonly RecordFields[], field: string): string[] => [...new Set(rows.map((row) => row[field]).filter((value): value is string => typeof value === "string" && value !== ""))];

/** Whether the field's name should be looked up: asked for, and not masked from this user. */
const wanted = (field: string, asked: readonly string[], masked: readonly string[]) => asked.includes(field) && !masked.includes(field);

/**
 * The names for a page of rows of one table, one result for each row in the same order; undefined where the row has no entry.
 * `asked` is the fields the request asked for; `masked` is the ones this user may not see.
 */
export async function referenceNamesFor(
  store: ReferenceStore, table: TableName, rows: readonly RecordFields[], asked: readonly string[], masked: readonly string[],
): Promise<Array<ReferenceNames | undefined>> {
  const lookups: Array<{ entry: keyof ReferenceNames; field: string; nameOf: NameOf | undefined }> = [];
  if (table === "interaction" && wanted("interactionType", asked, masked) && stringsOf(rows, "interactionType").length > 0) {
    lookups.push({ entry: "interactionType", field: "interactionType", nameOf: await readNames(store, "interaction-type", { fields: ["code", "name", "active"], pageSize: 100 }, "code") });
  }
  if (table === "interaction" && wanted("sentiment", asked, masked) && stringsOf(rows, "sentiment").length > 0) {
    lookups.push({ entry: "sentiment", field: "sentiment", nameOf: await readNames(store, "rating-value", { where: { scale: "sentiment" }, fields: ["code", "name", "active"], pageSize: 100 }, "code") });
  }
  const categoryIds = stringsOf(rows, "category");
  if (table === "issue" && wanted("category", asked, masked) && categoryIds.length > 0) {
    lookups.push({ entry: "category", field: "category", nameOf: await readNames(store, "category", { whereIn: { field: "id", values: categoryIds.slice(0, 100) }, fields: ["name", "active"], pageSize: 100 }, "id") });
  }
  return rows.map((row) => {
    const names: ReferenceNames = {};
    for (const { entry, field, nameOf } of lookups) {
      const value = row[field];
      const found = nameOf === undefined || typeof value !== "string" ? undefined : nameOf(value);
      if (found !== undefined) names[entry] = found;
    }
    return Object.keys(names).length === 0 ? undefined : names;
  });
}
