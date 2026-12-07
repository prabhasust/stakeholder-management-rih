// F-014 (FR-019, FR-021; A-08): what a move and a rename of an organisation change.
// - A rename keeps the name it replaces (`earlierName`) and the Canberra date it changed (`nameChangedOn`), written in
//   the same store write as the new name, so the two can never disagree. Only the latest earlier name is kept.
// - A move changes the organisation's own parent and nothing else: its units and people stay under it, and nothing it
//   holds changes scope or level (a record keeps its own, NFR-DAT-01).
import type { RecordFields } from "../../../../connectors/record-store/port";

/** Canberra follows the Australia/Sydney rules, so the date a rename is kept under is Sydney's (F-010 date format). */
const CANBERRA_TIME_ZONE = "Australia/Sydney";

/** The Canberra date of a moment, as `YYYY-MM-DD`. */
export function canberraDayOf(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: CANBERRA_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/**
 * The fields a rename writes: the new name, the name it replaces and the date. When the name sent is the stored name,
 * nothing is a rename and an empty object is given (the earlier name must not become the current one).
 */
export function renameFieldsOf(storedName: unknown, newName: string, now: Date): RecordFields {
  if (storedName === newName) return {};
  return { name: newName, earlierName: typeof storedName === "string" ? storedName : null, nameChangedOn: canberraDayOf(now) } as RecordFields;
}
