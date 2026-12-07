// The values a timeline's filters may offer for interactions (F-016 FR-012; getTimelineFilterChoices). They are worked
// out over the interactions of this timeline that the user may open, and over nothing else, so a person, role, topic or
// owner the user cannot see on any of them is never offered and nothing can be learned from the list (FS-ACC-03):
// - the interactions are read through F-006 as the user (another user's draft and a removed interaction are not read);
// - people and roles come from links the user may open to people the user may open (entry-people.ts);
// - the owners are the hub users who own those interactions, named as the register names them.
// At most `scanLimit` interactions are looked at; `complete` is false when more exist (contract TimelineFilterChoices).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { listRecords, rememberDraftOwners } from "../access/access-reads";
import { hubUserNamesOf } from "../register/register-facts";
import { TimelineReadFailure, type KindChoices, type TimelineKindCall } from "../timeline/entry-kinds";
import { entryPeopleOf } from "./entry-people";
import { interactionTypesOf, typeRefOf } from "./interaction-types";

const STORE_PAGE_SIZE = 100;
/**
 * People in one `linkedPersonIn`. The store takes 100, but a reply with more rows than a page holds the whole query in
 * its next-page address, which the store contract caps at 2,000 characters: 25 ids already take 1,900 with no filter,
 * and 20 leave room for the filters. The register reader batches shared values for the same reason (register-reads.ts).
 */
export const PEOPLE_PER_QUERY = 20;
/** The most values each list holds (contract TimelineFilterChoices). */
const MOST = { types: 40, roles: 200, topics: 200, people: 500, owners: 200 } as const;
const CHOICE_FIELDS = ["interactionType", "responsiblePerson", "status", "occurredAt"];

const textOf = (value: unknown): string | null => (typeof value === "string" ? value : null);
const byName = <T extends { name: string; id?: string; code?: string }>(first: T, second: T) =>
  first.name < second.name ? -1 : first.name > second.name ? 1 : (first.id ?? first.code ?? "") < (second.id ?? second.code ?? "") ? -1 : 1;

/** Unwraps a read, so a failed store read fails the whole call with its failure. */
function readOrThrow<T>(read: { ok: true; value: T } | { ok: false; failure: ConstructorParameters<typeof TimelineReadFailure>[0] }): T {
  if (!read.ok) throw new TimelineReadFailure(read.failure);
  return read.value;
}

/** The interactions of the timeline's people, up to `scanLimit`, each once; and whether there were more. */
async function scanned(call: TimelineKindCall, scanLimit: number): Promise<{ rows: StoredRecord[]; complete: boolean }> {
  const found = new Map<string, StoredRecord>();
  let complete = true;
  for (let start = 0; start < call.subjectPeople.length && complete; start += PEOPLE_PER_QUERY) {
    let cursor: string | undefined;
    do {
      const listed = await listRecords(call.reader.request, "interaction", {
        fields: CHOICE_FIELDS, linkedPersonIn: call.subjectPeople.slice(start, start + PEOPLE_PER_QUERY), pageSize: STORE_PAGE_SIZE, cursor,
      });
      if (listed.status === "failure") throw new TimelineReadFailure(listed);
      for (const row of listed.value.records) found.set(row.id, row);
      cursor = listed.value.nextCursor;
      if (found.size >= scanLimit && cursor !== undefined) complete = false;
    } while (cursor !== undefined && complete);
  }
  return { rows: [...found.values()].slice(0, scanLimit), complete };
}

/** The topics of each interaction, one read each: a retired topic is offered too, as the entries it is on still hold it. */
async function topicsOf(call: TimelineKindCall, rows: readonly StoredRecord[]): Promise<KindChoices["topics"]> {
  const topics = new Map<string, KindChoices["topics"][number]>();
  for (const row of rows) {
    const related = await call.reader.request.store.listRelated("interaction", row.id, "topics", { fields: ["name", "active"] });
    if (related.status === "failure") throw new TimelineReadFailure(related);
    for (const topic of related.value.records) topics.set(topic.id, { id: topic.id, name: textOf(topic.name) ?? "", retired: topic.active === false });
  }
  return [...topics.values()].sort(byName);
}

/** @param scanLimit at most this many interactions are looked at (the contract's 1,000) */
export async function interactionChoicesOf(call: TimelineKindCall, scanLimit: number): Promise<KindChoices> {
  const { rows, complete } = await scanned(call, scanLimit);
  const types = await interactionTypesOf(call.reader);
  rememberDraftOwners(call.reader.request, rows.map((row) => ({ id: row.id, status: row.status, responsiblePerson: row.responsiblePerson })));
  const { peopleOf: people } = await entryPeopleOf(call.reader, rows.map((row) => ({ id: row.id, occurredAt: Date.parse(String(row.occurredAt)) })));

  const shownPeople = new Map<string, { id: string; displayName: string }>();
  const shownRoles = new Map<string, KindChoices["roles"][number]>();
  for (const onEntry of people.values()) {
    for (const person of onEntry) {
      shownPeople.set(person.id, { id: person.id, displayName: person.displayName });
      for (const role of person.roles) shownRoles.set(role.id, role);
    }
  }
  const typeCodes = [...new Set(rows.map((row) => textOf(row.interactionType)).filter((code): code is string => code !== null))];
  const ownerIds = [...new Set(rows.map((row) => textOf(row.responsiblePerson)).filter((id): id is string => id !== null))];
  const ownerName = readOrThrow(await hubUserNamesOf(call.reader, ownerIds));

  return {
    types: typeCodes.map((code) => typeRefOf(types, code)).sort(byName).slice(0, MOST.types),
    roles: [...shownRoles.values()].sort(byName).slice(0, MOST.roles),
    topics: (await topicsOf(call, rows)).slice(0, MOST.topics),
    people: [...shownPeople.values()].sort((first, second) => (first.displayName < second.displayName ? -1 : first.displayName > second.displayName ? 1 : first.id < second.id ? -1 : 1)).slice(0, MOST.people),
    owners: ownerIds.map(ownerName).sort((first, second) => (first.displayName < second.displayName ? -1 : first.displayName > second.displayName ? 1 : first.id < second.id ? -1 : 1)).slice(0, MOST.owners),
    complete,
  };
}
