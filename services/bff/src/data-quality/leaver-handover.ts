// F-031 T071 (FR-015, NFR-DAT-09; data-model sections 3 and 4): the "Leaver handover" list. A leaver is a hub user whose internal person the
// directory has marked Left. Every stewarded record the user may open that the leaver still holds a part of is listed with the leaver and the
// parts they hold: steward, current primary owner, current secondary owner. Nothing is stored and nothing is changed by the leaving: the
// list is worked out per request, so a record leaves it as soon as a new steward or owner is named. Drafts are private to their owner
// (BRU-03): a draft interaction or version is not a stewarded record, so it is never read here. (A position whose status is the word
// "draft" is a stewarded position like any other; the answer key lists one as a leaver part.)
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { currentAssignments } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import type { ListMatch } from "./data-quality-lists";
import type { StewardedRow } from "./stewarded-records";

export type LeaverPart = "steward" | "primary-owner" | "secondary-owner";
interface Held { leaver: string; part: LeaverPart }

const text = (value: unknown): string | undefined => (typeof value === "string" && value !== "" ? value : undefined);

/** The hub user ids of the internal people the directory marked Left. */
export function leaverIdsOf(departed: readonly StewardedRow[]): Set<string> {
  const ids = departed.filter((entry) => entry.row.personStatus === "left").map((entry) => text(entry.row.hubUser));
  return new Set(ids.filter((id): id is string => id !== undefined));
}

/** The current owner assignments of the leavers, by stakeholder id: who holds the part, and which part. */
async function ownerPartsOf(reader: RegisterReader, leavers: ReadonlySet<string>, now: Date): Promise<ReadResult<{ parts: Map<string, Held[]>; complete: boolean }>> {
  const parts = new Map<string, Held[]>();
  let complete = true;
  for (const leaver of leavers) {
    const read = await reader.listAll("relationship-assignment", { where: { internalUser: leaver }, fields: ["stakeholder", "internalUser", "assignmentType", "end"] });
    if (!read.ok) return read;
    complete &&= read.value.complete;
    const mine: StoredRecord[] = read.value.rows.filter((row) => row.internalUser === leaver);
    const add = (rows: StoredRecord[], part: LeaverPart) => rows.forEach((row) => parts.set(String(row.stakeholder), [...(parts.get(String(row.stakeholder)) ?? []), { leaver, part }]));
    add(currentAssignments(mine, "primary-owner", now), "primary-owner");
    add(currentAssignments(mine, "secondary", now), "secondary-owner");
  }
  return { ok: true, value: { parts, complete } };
}

const PART_ORDER: readonly LeaverPart[] = ["steward", "primary-owner", "secondary-owner"];

/**
 * The records of `leaver-handover`. A record shows one leaver: the first of its parts in the order steward, primary owner, secondary owner;
 * `parts` are the parts that leaver holds. When those are handed over, a second leaver's parts show next.
 */
export async function leaverHandoverMatches(
  reader: RegisterReader, input: { rows: readonly StewardedRow[]; departed: readonly StewardedRow[]; now: Date },
): Promise<ReadResult<{ matches: ListMatch[]; complete: boolean }>> {
  const leavers = leaverIdsOf(input.departed);
  if (leavers.size === 0) return { ok: true, value: { matches: [], complete: true } };
  const owned = await ownerPartsOf(reader, leavers, input.now);
  if (!owned.ok) return owned;
  const matches: ListMatch[] = [];
  for (const entry of input.rows) {
    const held: Held[] = [];
    const steward = text(entry.row.steward);
    if (steward !== undefined && leavers.has(steward)) held.push({ leaver: steward, part: "steward" });
    if (entry.type === "person" || entry.type === "organisation") held.push(...(owned.value.parts.get(entry.row.id) ?? []));
    if (held.length === 0) continue;
    held.sort((first, second) => PART_ORDER.indexOf(first.part) - PART_ORDER.indexOf(second.part));
    const leaver = held[0].leaver;
    matches.push({ entry, reasons: ["leaver-part"], leaver, parts: held.filter((one) => one.leaver === leaver).map((one) => one.part) });
  }
  return { ok: true, value: { matches, complete: owned.value.complete } };
}
