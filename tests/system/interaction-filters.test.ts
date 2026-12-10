// T026 (TS-09; FR-012, SC-004, FS-INT-04, FS-DM-05, FS-ACC-03, FS-ACC-04): the filters of a timeline and the choices
// they offer, through the started system as each seeded user of the interaction answer key. Every expected entry comes
// from the key or the records seed, never from the hub's own replies.
// - Each planned combination (type, role, topic, dates, person, owner, keyword, several together) gives the entries the
//   key lists, in the timeline's own order, and the choices are the key's.
// - One filter at a time: role, person, owner and keyword on the key's timelines.
// - Choices come only from entries the user may open: no person, role, topic or owner that is not on one of them.
// - A person filter naming a hidden or unknown person is 400 naming filters.person, with one body for both.
// - A retired type is still filterable. Paging a filtered timeline by 1 gives the same entries as one page of 100.
// What a hidden link or an unreadable summary may not tell is in tests/security/interaction-filter-leaks.test.ts.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  interactionContractErrors, interactionDoors, keyFilterCases, keyNow, keyPersonTimelines, keyTimelines, onRunDayDate, problemWithoutRequestId, timelinePages,
  type CaseTimeline, type KeyFilterCase, type TimelineEntryReply,
} from "../support/interaction-doors";
import { personHiddenFrom } from "../support/interaction-writes";
import { keySeedView } from "../support/interaction-pack";
import { hubUser, seedRow, sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
let runDay: Date;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  runDay = new Date();
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The timeline a combination is for: the key lists the record's type with its timelines (an organisation's or a person's). */
const subjectOf = (combination: KeyFilterCase) => ({
  recordType: keyTimelines().find((timeline) => timeline.recordId === combination.timeline)?.recordType ?? ("person" as "person" | "organisation"),
  recordId: combination.timeline,
});
const label = (combination: KeyFilterCase) => `${combination.caseId} ${combination.seededUser} ${JSON.stringify(combination.filters)}`;

/** The key's filters on the run day: a date range moves with the records the mock moved. */
function filtersOnRunDay(filters: Record<string, string>): Record<string, string> {
  return {
    ...filters,
    ...(filters.from === undefined ? {} : { from: onRunDayDate(filters.from, runDay) }),
    ...(filters.to === undefined ? {} : { to: onRunDayDate(filters.to, runDay) }),
  };
}

const idsOf = (pages: TimelineEntryReply[][]) => pages.flat().map((entry) => entry.id);
const everyEntry = async (user: string, timeline: { recordType: "person" | "organisation"; recordId: string }, filters?: Record<string, string>) =>
  timelinePages(system, await system.tokenFor(user), timeline, 100, filters);

/** Each (user, record) of the key's timelines once, with its entries: the key's own view of what the user may see. */
const keyViews = (): CaseTimeline[] => [...new Map(keyTimelines()
  .filter((timeline) => timeline.expect === "ok")
  .map((timeline) => [`${timeline.seededUser} ${timeline.recordId}`, timeline])).values()];

const view = keySeedView(Date.parse(keyNow()));
/** The commitments on a timeline, by the key's rule over the records seed (the key file names the interactions only). */
const commitmentsOf = (timeline: CaseTimeline): string[] => view.timelineOfRecord(hubUser(timeline.seededUser), timeline.recordType, view.byId.get(timeline.recordId)!).commitmentIds ?? [];

const seedColumn =(id: string, column: string) => String(seedRow(id)?.row[column] ?? "");

/** Sends the filters and expects exactly these entries, in the order the unfiltered timeline gives them. */
async function expectFiltered(timeline: CaseTimeline, filters: Record<string, string>, expectedIds: readonly string[]): Promise<void> {
  const what = `${timeline.caseId} ${timeline.seededUser} ${JSON.stringify(filters)}`;
  const expected = new Set(expectedIds);
  const inOwnOrder = idsOf(await everyEntry(timeline.seededUser, timeline)).filter((id) => expected.has(id));
  expect(inOwnOrder.length, `${what}: the unfiltered timeline holds every expected entry`).toBe(expected.size);
  expect(idsOf(await everyEntry(timeline.seededUser, timeline, filters)), what).toEqual(inOwnOrder);
}

describe("TS-09 the key holds filter combinations", () => {
  it("fr_012 has combinations for several users and every kind of filter", () => {
    const names = new Set(keyFilterCases().flatMap((combination) => Object.keys(combination.filters)));
    expect([...names].sort()).toEqual(["from", "owner", "person", "q", "role", "to", "topic", "type"]);
    expect(new Set(keyFilterCases().map((combination) => combination.seededUser)).size).toBeGreaterThan(1);
  });
});

describe("TS-09 each planned combination gives the key's entries (FR-012, SC-004)", () => {
  it("fr_012 the entries, in the timeline's own order, equal the key for each user and combination", async () => {
    for (const combination of keyFilterCases()) {
      const expected = new Set(combination.entryIds);
      const unfiltered = idsOf(await everyEntry(combination.seededUser, subjectOf(combination)));
      const filtered = idsOf(await everyEntry(combination.seededUser, subjectOf(combination), filtersOnRunDay(combination.filters)));
      expect([...filtered].sort(), label(combination)).toEqual([...expected].sort());
      expect(filtered, label(combination)).toEqual(unfiltered.filter((id) => expected.has(id)));
    }
  }, 600_000);

  it("fr_012 the choices of the timeline equal the key's: types, roles, topics, people and owners from its entries", async () => {
    const seen = new Set<string>();
    for (const combination of keyFilterCases()) {
      const once = `${combination.seededUser} ${combination.timeline}`;
      if (seen.has(once)) continue;
      seen.add(once);
      const reply = await interactionDoors.getFilterChoices(system, await system.tokenFor(combination.seededUser), subjectOf(combination));
      expect(reply.status, once + reply.text).toBe(200);
      expect(interactionContractErrors("TimelineFilterChoices", reply.body), once).toEqual([]);
      const offered = (list: Array<{ id?: string; code?: string }>) => list.map((choice) => choice.id ?? choice.code).sort();
      for (const name of ["types", "roles", "topics", "people", "owners"] as const) {
        expect(offered(reply.body[name]), `${once} ${name}`).toEqual([...combination.choices[name]].sort());
      }
      expect(reply.body.complete, once).toBe(true);
    }
  }, 300_000);
});

describe("TS-09 one filter at a time, with the expected entries from the key and the records seed", () => {
  it("fr_012 the role filter keeps the interactions where the key shows the user a link of that role", async () => {
    let sent = 0;
    for (const timeline of keyViews().filter((candidate) => candidate.recordType === "person")) {
      for (const role of new Set(timeline.entries.flatMap((entry) => entry.people.flatMap((person) => person.roles)))) {
        await expectFiltered(timeline, { role }, timeline.entries.filter((entry) => entry.people.some((person) => person.roles.includes(role))).map((entry) => entry.id));
        sent += 1;
      }
    }
    expect(sent).toBeGreaterThan(10);
  }, 600_000);

  it("fr_012 the person filter keeps the interactions the key shows that person on", async () => {
    let narrowed = 0;
    for (const timeline of keyViews().filter((candidate) => candidate.entries.length > 0)) {
      for (const person of [...new Set(timeline.entries.flatMap((entry) => entry.people.map((one) => one.person)))].slice(0, 4)) {
        const expected = timeline.entries.filter((entry) => entry.people.some((one) => one.person === person)).map((entry) => entry.id);
        await expectFiltered(timeline, { person }, expected);
        if (expected.length < timeline.entries.length) narrowed += 1;
      }
    }
    expect(narrowed, "some person filter leaves entries out").toBeGreaterThan(0);
  }, 600_000);

  it("fr_012 the owner filter keeps the interactions that owner holds, and an owner of none finds nothing", async () => {
    const ownerOf = (id: string) => seedColumn(id, "_srih_responsibleperson_value");
    let narrowed = 0;
    for (const timeline of keyViews().filter((candidate) => candidate.entries.length > 0)) {
      const owners = [...new Set(timeline.entries.map((entry) => ownerOf(entry.id)))];
      for (const owner of owners) {
        const expected = timeline.entries.filter((entry) => ownerOf(entry.id) === owner).map((entry) => entry.id);
        await expectFiltered(timeline, { owner }, expected);
        if (expected.length < timeline.entries.length) narrowed += 1;
      }
      const ownsNone = seededUsers().find((user) => !owners.includes(user.hubUserId))!.hubUserId;
      await expectFiltered(timeline, { owner: ownsNone }, []);
    }
    expect(narrowed, "some owner filter leaves entries out").toBeGreaterThan(0);
  }, 600_000);

  it("fr_012 the keyword is case-insensitive over the subject and the summary the seed holds", async () => {
    const wordsOf = (text: string) => text.split(/[^A-Za-z]+/).filter((word) => word.length >= 5);
    const textOfEntry = (id: string) => `${seedColumn(id, "srih_subject")} ${seedColumn(id, "srih_summary")}`.toLowerCase();
    let triedInSummaryOnly = 0;
    for (const timeline of keyViews().filter((candidate) => candidate.entries.length > 0)) {
      for (const entry of timeline.entries.slice(0, 3)) {
        const subject = seedColumn(entry.id, "srih_subject");
        const onlyInSummary = wordsOf(seedColumn(entry.id, "srih_summary")).find((word) => !subject.toLowerCase().includes(word.toLowerCase()));
        if (onlyInSummary !== undefined) triedInSummaryOnly += 1;
        for (const word of [wordsOf(subject)[0], onlyInSummary].filter((candidate): candidate is string => candidate !== undefined)) {
          const q = word.toUpperCase();
          // The commitment kind keeps the keyword filter (F-021 TB-01): the commitments whose title holds the word stay.
          const kept = commitmentsOf(timeline).filter((id) => String(view.byId.get(id)?.row.srih_title ?? "").toLowerCase().includes(q.toLowerCase()));
          await expectFiltered(timeline, { q }, [...timeline.entries.filter((candidate) => textOfEntry(candidate.id).includes(q.toLowerCase())).map((candidate) => candidate.id), ...kept]);
        }
      }
    }
    expect(triedInSummaryOnly, "words found only in a summary were tried").toBeGreaterThan(0);
  }, 600_000);
});

describe("TS-09 what a filter may and may not reveal (FS-ACC-03, FS-ACC-04)", () => {
  it("fs_acc_03 choices hold only people, roles and types that are on entries the user may open", async () => {
    for (const timeline of keyPersonTimelines().filter((candidate) => candidate.expect === "ok")) {
      const entries = (await everyEntry(timeline.seededUser, timeline)).flat();
      const reply = await interactionDoors.getFilterChoices(system, await system.tokenFor(timeline.seededUser), { recordType: timeline.recordType, recordId: timeline.recordId });
      expect(reply.status, reply.text).toBe(200);
      const onEntries = {
        people: new Set(entries.flatMap((entry) => entry.people.map((person) => person.id))),
        roles: new Set(entries.flatMap((entry) => entry.people.flatMap((person) => person.roles.map((role) => role.id)))),
        types: new Set(entries.map((entry) => entry.type?.code)),
      };
      for (const person of reply.body.people) expect(onEntries.people.has(person.id), `${timeline.caseId} person`).toBe(true);
      for (const role of reply.body.roles) expect(onEntries.roles.has(role.id), `${timeline.caseId} role`).toBe(true);
      for (const type of reply.body.types) expect(onEntries.types.has(type.code), `${timeline.caseId} type`).toBe(true);
      if (entries.length === 0) expect([reply.body.people, reply.body.roles, reply.body.topics, reply.body.owners, reply.body.types]).toEqual([[], [], [], [], []]);
    }
  }, 600_000);

  it("fs_acc_04 a person filter naming a hidden person and one naming an unknown id are 400 naming filters.person, in one body", async () => {
    const timeline = keyPersonTimelines().find((candidate) => candidate.expect === "ok")!;
    const hidden = personHiddenFrom(timeline.seededUser);
    expect(hidden, "the seed has a person this user may not open").toBeDefined();
    const token = await system.tokenFor(timeline.seededUser);
    const asked = (person: string) => interactionDoors.getTimeline(system, token, { recordType: timeline.recordType, recordId: timeline.recordId, filters: { person } });
    const hiddenReply = await asked(hidden!.id);
    const unknownReply = await asked("00000000-0000-4000-8000-0000000000aa");
    expect([hiddenReply.status, hiddenReply.body.field]).toEqual([400, "filters.person"]);
    expect([unknownReply.status, unknownReply.body.field]).toEqual([400, "filters.person"]);
    expect(problemWithoutRequestId(hiddenReply)).toEqual(problemWithoutRequestId(unknownReply));
  }, 120_000);
});

describe("TS-09 a date that is on no calendar (T061; FR-012, FR-028)", () => {
  it("fr_012 an impossible from or to date is 400 naming that filter, and a real leap day is accepted", async () => {
    const timeline = keyPersonTimelines().find((candidate) => candidate.expect === "ok")!;
    const token = await system.tokenFor(timeline.seededUser);
    const asked = (filters: Record<string, string>) => interactionDoors.getTimeline(system, token, { recordType: timeline.recordType, recordId: timeline.recordId, filters });
    for (const name of ["from", "to"]) {
      for (const day of ["2026-13-01", "2026-00-10", "2026-02-30", "2027-02-29", "2026-06-00"]) {
        const reply = await asked({ [name]: day });
        expect([reply.status, reply.body.field], `${name} ${day}`).toEqual([400, `filters.${name}`]);
      }
      expect((await asked({ [name]: "2028-02-29" })).status, `${name} leap day`).toBe(200);
      // The last day a four-digit year can name is a real date too.
      expect((await asked({ [name]: "9999-12-31" })).status, `${name} last day`).toBe(200);
    }
  }, 120_000);
});

describe("TS-09 retired values and paging with a filter", () => {
  it("fr_012 a retired type is still a filter that works, and finds the interactions of that type", async () => {
    const isFax = (id: string) => seedColumn(id, "srih_interactiontype") === "fax";
    const timeline = keyViews().find((candidate) => candidate.entries.some((entry) => isFax(entry.id)));
    expect(timeline, "the key holds a timeline with an interaction of the retired type").toBeDefined();
    await expectFiltered(timeline!, { type: "fax" }, timeline!.entries.filter((entry) => isFax(entry.id)).map((entry) => entry.id));
  }, 60_000);

  it("fr_012 paging a filtered timeline one at a time repeats nothing and misses nothing", async () => {
    // Every kind of filter is tried: one that the store applies (type, dates, topic) and one applied after the read (role, person).
    const several = keyFilterCases().filter((candidate) => candidate.entryIds.length > 1);
    const oneOfEachKind = [...new Map(several.map((candidate) => [Object.keys(candidate.filters).join(), candidate])).values()];
    expect(oneOfEachKind.some((candidate) => "person" in candidate.filters)).toBe(true);
    for (const combination of oneOfEachKind) {
      const token = await system.tokenFor(combination.seededUser);
      const filters = filtersOnRunDay(combination.filters);
      const whole = idsOf(await timelinePages(system, token, subjectOf(combination), 100, filters));
      const oneByOne = idsOf(await timelinePages(system, token, subjectOf(combination), 1, filters));
      expect(oneByOne, label(combination)).toEqual(whole);
      expect(new Set(oneByOne).size, label(combination)).toBe(oneByOne.length);
    }
  }, 600_000);
});
