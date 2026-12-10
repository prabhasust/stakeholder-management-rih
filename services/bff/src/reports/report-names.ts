// F-027: the names shown beside ids (data-model section 4.4). They are the hub's own reads as the viewer, so no name
// goes to the reporting service. Organisation names come with the live re-read (row-check.ts); roles and topics here.
import type { TableName } from "../../../../packages/canonical-model/types";
import { problemOfStoreFailure } from "../api/register-problems";
import type { RegisterReader } from "../register/register-reads";
import { failedWith, succeeded, textOf, type Result } from "./report-types";

/** The longest label or name a reply carries (contract maxLength). */
export const MOST_LABEL = 200;

export const shortened = (text: string): string => text.slice(0, MOST_LABEL);

/** Names by id. An id the viewer's read does not return has no name, and is then not offered or shown. */
export async function readNames(reader: RegisterReader, table: "role" | "topic", ids: readonly string[]): Promise<Result<Map<string, string>>> {
  const read = await reader.listIn(table as TableName, "id", ids, { fields: ["name"], includeArchived: true });
  if (!read.ok) return failedWith(problemOfStoreFailure(reader.settingsStoreFailure() ?? read.failure, "many"));
  const names = read.value.flatMap((row) => (textOf(row.name) === "" ? [] : [[row.id, shortened(textOf(row.name))] as const]));
  return succeeded(new Map(names));
}
