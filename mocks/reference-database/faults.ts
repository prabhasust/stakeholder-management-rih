// The database mock's one fault that changes what a page holds (mock specification section 5). `down`, `slow`, `throttled`
// and `bad_data` are answered by the shared core.
import { PAGE_SIZE, type ReferenceRowValue } from "./store";

/** How many rows a page takes from the list. `duplicate` takes one fewer, so the repeated row still fits the page limit of 50. */
export const rowsPerPage = (faultMode: string): number => (faultMode === "duplicate" ? PAGE_SIZE - 1 : PAGE_SIZE);

/** `duplicate`: one row of the page is repeated, here the last. CON-25 drops the repeat by `rowId`. */
export function withRepeatedRow(page: readonly ReferenceRowValue[], faultMode: string): ReferenceRowValue[] {
  return faultMode === "duplicate" && page.length > 0 ? [...page, page[page.length - 1]] : [...page];
}
