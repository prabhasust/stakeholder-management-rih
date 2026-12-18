// F-035 T038 (FR-003, FR-009, FR-010; DEC-F035-09 option (a); research R-03): the activity entries of a confirmed interaction.
// A confirmed interaction gives one `interaction-confirmed` entry for each person linked to it and for each distinct current
// organisation of those people. There may be many (40 links with 40 organisations give 80), and a change set takes 2 to 60
// writes, so the entries go in sets written BEFORE the interaction's own set. The interaction's set is last: the feed lists an
// entry only once its interaction is confirmed (FR-009), so nothing shows until the last set is written.
// Every entry's id comes from the change alone (activity-ids.ts), so a set sent again, in this call or in a later one, meets
// the entries it already wrote and writes nothing twice.
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import type { RegisterReader } from "../register/register-reads";
import { entriesFor, type DoorChange } from "./door-entries";
import { entrySetsOf } from "./activity-writes";

/** A person linked to the interaction and the organisation they are in now, if any. */
export interface LinkedPersonFacts {
  person: string;
  organisation: string | null;
}

/** The changes to write for a confirmed interaction: each person once, then each organisation once. */
export function confirmedChanges(interaction: string, revision: string, linked: readonly LinkedPersonFacts[]): DoorChange[] {
  const people = [...new Set(linked.map((entry) => entry.person.toLowerCase()))];
  const organisations = [...new Set(linked.map((entry) => entry.organisation?.toLowerCase()).filter((id): id is string => id !== undefined))];
  const named = (recordTable: "person" | "organisation") => (record: string): DoorChange =>
    ({ recordTable, record, change: "interaction-confirmed", revision, related: interaction });
  return [...people.map(named("person")), ...organisations.map(named("organisation"))];
}

export interface PlannedSets {
  /** Sets to write first, each of 2 to 60 writes, in order. */
  before: ChangeSetWrite[][];
  /** The entries that fit beside the interaction's own writes, to be added to its set (empty when `before` is used). */
  beside: ChangeSetWrite[];
}

/** Splits the entries between the interaction's set and sets of their own (activity-writes.ts `entrySetsOf`). */
export function planEntrySets(entries: readonly ChangeSetWrite[], interactionWriteCount: number): PlannedSets {
  const { withInteraction, separate } = entrySetsOf(entries, interactionWriteCount);
  return { before: separate, beside: withInteraction };
}

/**
 * The entry writes of an interaction confirmed now, from the people linked to it. Each person's current organisation is read
 * as the user: a person the user cannot read gets no entry (the most restrictive answer), as the confirm rule counts them
 * without naming them. Gives the failure when the read fails, so the door can answer with its own failure words.
 */
export async function confirmedEntryWrites(
  reader: RegisterReader, interaction: string, revision: string, personIds: readonly string[], now: Date,
): Promise<{ entries: ChangeSetWrite[] } | { failure: ConnectorFailureResult }> {
  const wanted = [...new Set(personIds.map((id) => id.toLowerCase()))];
  const read = wanted.length === 0 ? { ok: true as const, value: [] } : await reader.listIn("person", "id", wanted, { fields: ["organisation"], includeArchived: true });
  if (!read.ok) return { failure: read.failure };
  const linked = read.value.map((row): LinkedPersonFacts => ({ person: row.id, organisation: typeof row.organisation === "string" ? row.organisation : null }));
  return { entries: await entriesFor(reader, confirmedChanges(interaction, revision, linked), now) };
}

/** How often one set is tried before its failure is given (the first try and two more). */
const TRIES_PER_SET = 3;

/**
 * Writes each set on its own, in order. A set that fails is sent again alone with the same ids; a `conflict` means the store
 * already holds it (the ids are fixed by the change), so it counts as written. The first set that is still failing after its
 * tries stops the rest, and its failure is returned. Nothing returned means every set is written.
 */
export async function writeSetsOneByOne(
  apply: (set: ChangeSetWrite[]) => Promise<ConnectorResult<unknown>>, sets: readonly ChangeSetWrite[][],
): Promise<ConnectorFailureResult | undefined> {
  for (const set of sets) {
    let last: ConnectorFailureResult | undefined;
    for (let attempt = 0; attempt < TRIES_PER_SET; attempt += 1) {
      const result = await apply(set);
      if (result.status === "success" || result.error.category === "conflict") { last = undefined; break; }
      last = result;
    }
    if (last) return last;
  }
  return undefined;
}
