// T026 (TS-09; FR-012, SC-004, FS-INT-04, FS-DM-05, FS-ACC-03, FS-ACC-04): the filters of a person's timeline and the
// choices they offer, through the started system as each seeded user of the interaction answer key.
// - Each planned combination (type, role, topic, dates, and role with type) gives the entries the key lists, in the
//   timeline's own order, and the choices are the key's.
// - A role filter keeps only interactions where the user can see a link with that role; a hidden link does not count.
// - The keyword is case-insensitive over the subject and the summary, never over a summary the user may not read.
// - Choices come only from entries the user may open: no person, role, topic or owner that is not on one of them.
// - A person filter naming a hidden or unknown person is 400 naming filters.person, with one body for both.
// - A retired type is still filterable. Paging a filtered timeline by 1 gives the same entries as one page of 100.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  interactionContractErrors, interactionDoors, keyFilterCases, keyPersonTimelines, keyTimelines, onRunDayDate, problemWithoutRequestId, timelinePages,
  type KeyFilterCase, type TimelineEntryReply,
} from "../support/interaction-doors";
import { personHiddenFrom } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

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

describe("TS-09 the key holds filter combinations", () => {
  it("fr_012 has combinations for several users and kinds of filter", () => {
    const names = new Set(keyFilterCases().flatMap((combination) => Object.keys(combination.filters)));
    expect([...names].sort()).toEqual(expect.arrayContaining(["from", "role", "to", "type"]));
    expect(keyFilterCases().length).toBeGreaterThan(10);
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

  it("fr_012 the choices of the timeline equal the key's: types, roles and topics from its entries", async () => {
    const seen = new Set<string>();
    for (const combination of keyFilterCases()) {
      const once = `${combination.seededUser} ${combination.timeline}`;
      if (seen.has(once)) continue;
      seen.add(once);
      const reply = await interactionDoors.getFilterChoices(system, await system.tokenFor(combination.seededUser), subjectOf(combination));
      expect(reply.status, once + reply.text).toBe(200);
      expect(interactionContractErrors("TimelineFilterChoices", reply.body), once).toEqual([]);
      expect(reply.body.types.map((type: { code: string }) => type.code).sort(), once).toEqual([...combination.choices.types].sort());
      expect(reply.body.roles.map((role: { id: string }) => role.id).sort(), once).toEqual([...combination.choices.roles].sort());
      expect(reply.body.topics.map((topic: { id: string }) => topic.id).sort(), once).toEqual([...combination.choices.topics].sort());
      expect(reply.body.complete, once).toBe(true);
    }
  }, 300_000);
});

describe("TS-09 what a filter may and may not reveal (FS-ACC-03, FS-ACC-04)", () => {
  it("fr_012 a role filter keeps only interactions with a link of that role the user can see", async () => {
    for (const timeline of keyPersonTimelines().filter((candidate) => candidate.expect === "ok")) {
      const entries = (await everyEntry(timeline.seededUser, timeline)).flat();
      const roles = new Set(entries.flatMap((entry) => entry.people.flatMap((person) => person.roles.map((role) => role.id))));
      for (const role of roles) {
        const expected = entries.filter((entry) => entry.people.some((person) => person.roles.some((held) => held.id === role))).map((entry) => entry.id);
        expect(idsOf(await everyEntry(timeline.seededUser, timeline, { role })), `${timeline.caseId} ${timeline.seededUser} ${role}`).toEqual(expected);
      }
    }
  }, 600_000);

  it("fr_012 the keyword is case-insensitive over subject and summary, and never over a summary the user may not read", async () => {
    for (const timeline of keyPersonTimelines().filter((candidate) => candidate.expect === "ok" && candidate.entries.length > 0)) {
      const entries = (await everyEntry(timeline.seededUser, timeline)).flat();
      for (const entry of entries.slice(0, 3)) {
        const words = [entry.subject, entry.summary ?? ""].flatMap((text) => text.split(/\s+/)).filter((word) => word.length >= 5);
        for (const word of words.slice(0, 2)) {
          const q = word.toUpperCase();
          const expected = entries.filter((candidate) => `${candidate.subject} ${candidate.summary ?? ""}`.toLowerCase().includes(q.toLowerCase())).map((candidate) => candidate.id);
          expect(idsOf(await everyEntry(timeline.seededUser, timeline, { q })), `${timeline.caseId} ${timeline.seededUser} ${q}`).toEqual(expected);
        }
      }
    }
  }, 600_000);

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

  it("fr_012 a person filter on a person the user may open keeps the interactions that person is on", async () => {
    const timeline = keyPersonTimelines().find((candidate) => candidate.expect === "ok" && candidate.entries.length > 0)!;
    const entries = (await everyEntry(timeline.seededUser, timeline)).flat();
    const person = entries[0].people[0].id;
    const expected = entries.filter((entry) => entry.people.some((onEntry) => onEntry.id === person)).map((entry) => entry.id);
    expect(idsOf(await everyEntry(timeline.seededUser, timeline, { person }))).toEqual(expected);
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
  it("fr_012 a retired type is still a filter that works, and gives only entries of that type", async () => {
    const timeline = keyPersonTimelines().find((candidate) => candidate.expect === "ok")!;
    const reply = await interactionDoors.getTimeline(system, await system.tokenFor(timeline.seededUser), { recordType: timeline.recordType, recordId: timeline.recordId, filters: { type: "fax" } });
    expect(reply.status, reply.text).toBe(200);
    for (const entry of reply.body.entries as TimelineEntryReply[]) expect(entry.type?.code).toBe("fax");
  }, 60_000);

  it("fr_012 paging a filtered timeline one at a time repeats nothing and misses nothing", async () => {
    // Every kind of filter is tried: one that the store applies (type, dates, topic) and one applied after the read (role).
    for (const combination of keyFilterCases().filter((candidate) => candidate.entryIds.length > 1).slice(0, 12)) {
      const token = await system.tokenFor(combination.seededUser);
      const filters = filtersOnRunDay(combination.filters);
      const whole = idsOf(await timelinePages(system, token, subjectOf(combination), 100, filters));
      const oneByOne = idsOf(await timelinePages(system, token, subjectOf(combination), 1, filters));
      expect(oneByOne, label(combination)).toEqual(whole);
      expect(new Set(oneByOne).size, label(combination)).toBe(oneByOne.length);
    }
  }, 600_000);
});
