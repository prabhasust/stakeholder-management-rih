// F-031 T065 (FR-012, FR-014, NFR-DAT-07, DEC-F031-16; data-model section 6): the four measures on the Data quality summary, worked out per
// request over the stewarded records the user may open (stewarded-records.ts). Archived records and internal people are not in those
// rows, so they are never counted. Each measure is `count` of `total` and a whole-number percent (half up), which is null when the
// total is 0. Nothing is stored.
//   completeness     records that hold every field of their type's completeness list, of all records
//   currency         records with a review date that is not overdue, of all records that have a review date (an issue has none)
//   stewardCoverage  records whose steward is an eligible named user, of all records
//   unverified       external people and organisations marked unverified, of all external people and organisations
// A completeness list that cannot be read makes that measure unavailable (null, null, null); the others do not depend on it.
import type { GroupsOf } from "../activity/colleagues";
import { factsOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import { reviewStateOf } from "./data-quality-lists";
import { readCompleteness } from "./data-quality-settings";
import { STEWARDED_TABLES, type StewardedType } from "./record-flags";
import { stewardStateOf } from "./steward-eligibility";
import type { StewardedRow } from "./stewarded-records";

export interface Measure { count: number | null; total: number | null; percent: number | null }
export interface Measures { completeness: Measure; currency: Measure; stewardCoverage: Measure; unverified: Measure }

const TYPES: readonly StewardedType[] = ["person", "organisation", "issue", "position"];
const UNAVAILABLE: Measure = { count: null, total: null, percent: null };

/** A whole-number percent, half up; none when there is nothing to count (DEC-F031-16). */
export const percentOf = (count: number, total: number): number | null => (total === 0 ? null : Math.round((count * 100) / total));
const measureOf = (count: number, total: number): Measure => ({ count, total, percent: percentOf(count, total) });

/** "Filled" is any value that is not empty; a field masked from this user reads as empty (the user cannot see it). */
const isFilled = (value: unknown): boolean => value !== undefined && value !== null && String(value).trim() !== "";

/** What the measures are worked out from. */
export interface MeasureContext { rows: readonly StewardedRow[]; groupsOf: GroupsOf; settings: Parameters<typeof stewardStateOf>[0]["settings"]; today: string }

/** Completeness: the lists are read once per type; a type with no record is not read at all. Undefined when a list cannot be read. */
async function completenessOf(reader: RegisterReader, rows: readonly StewardedRow[]): Promise<Measure | undefined> {
  let complete = 0;
  for (const type of TYPES) {
    const ofType = rows.filter((entry) => entry.type === type);
    if (ofType.length === 0) continue;
    const list = await readCompleteness(reader, type);
    if (!list.ok) return undefined;
    complete += ofType.filter((entry) => list.value.every((field) => isFilled(entry.row[field]))).length;
  }
  return measureOf(complete, rows.length);
}

export async function measuresOf(reader: RegisterReader, context: MeasureContext): Promise<{ measures: Measures; settingsState: "readable" | "unavailable" }> {
  const { rows, today } = context;
  const completeness = await completenessOf(reader, rows);
  const dated = rows.filter((entry) => entry.type !== "issue");
  const named = rows.filter((entry) => stewardStateOf({
    steward: typeof entry.row.steward === "string" && entry.row.steward !== "" ? entry.row.steward : undefined,
    groupsOf: context.groupsOf, settings: context.settings, facts: factsOf(STEWARDED_TABLES[entry.type], entry.row),
  }) === "named");
  const verifiable = rows.filter((entry) => entry.type === "person" || entry.type === "organisation");
  return {
    measures: {
      completeness: completeness ?? UNAVAILABLE,
      currency: measureOf(dated.filter((entry) => reviewStateOf(entry, today) !== "overdue").length, dated.length),
      stewardCoverage: measureOf(named.length, rows.length),
      unverified: measureOf(verifiable.filter((entry) => entry.row.verified === false).length, verifiable.length),
    },
    settingsState: completeness === undefined ? "unavailable" : "readable",
  };
}
