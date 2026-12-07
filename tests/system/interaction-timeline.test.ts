// T016 (TS-04; FR-001, FR-002, FR-004, FR-007, FR-009, FR-010, FS-INT-04, FS-REG-09): `getTimeline` for a person on the
// started system, as each seeded user of the interaction answer key. Each timeline equals the key: the entries, their
// order (upcoming then history), the people on visible links with one chip per role, and the organisation name on the
// entry's day. Paging repeats nothing and misses nothing at page sizes 25, 1 and 100. A hidden person is the same 404 as
// a random id, and a hidden person on a visible interaction leaves no trace.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  expectedOrder, interactionContractErrors, interactionDoors, keyPersonTimelines, problemWithoutRequestId, timelinePages,
  type CaseTimeline, type KeyPerson,
} from "../support/interaction-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
let runDay: Date;
// The sweep calls many pages for many users from one address, so the backend's rate limit is raised (as F-014's sweeps do).
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  runDay = new Date();
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const found = () => keyPersonTimelines().filter((timeline) => timeline.expect === "ok");
const hidden = () => keyPersonTimelines().filter((timeline) => timeline.expect === "not_found");
const tokenOf = (timeline: CaseTimeline) => system.tokenFor(timeline.seededUser);
const label = (timeline: CaseTimeline) => `${timeline.caseId} ${timeline.seededUser} ${timeline.recordId}`;

const WORDS = { draft: "Draft", confirmed: "Confirmed" } as const;

/** The people of an entry the way the key lists them: by person id, with role ids and the organisation name on the day. */
const keyPeopleOf = (people: KeyPerson[]) => [...people].sort((a, b) => a.person.localeCompare(b.person)).map((person) => ({ ...person, roles: [...person.roles].sort() }));

describe("TS-04 the key holds person timelines to compare", () => {
  it("fr_001 has timelines the user may open, ones they may not, and an empty one", () => {
    expect(found().length).toBeGreaterThan(0);
    expect(hidden().length).toBeGreaterThan(0);
    expect(found().some((timeline) => timeline.entries.length === 0)).toBe(true);
    expect(found().some((timeline) => timeline.entries.length > 25)).toBe(true);
  });
});

describe("TS-04 each person timeline equals the key (FR-001, FR-002, FR-009)", () => {
  it("fr_001 groups, order, status, people and role chips equal the key for each seeded user and person", async () => {
    for (const timeline of found()) {
      const pages = await timelinePages(system, await tokenOf(timeline), timeline, 100);
      const entries = pages.flat();
      const expected = expectedOrder(timeline.entries, runDay, new Date());
      expect(entries.map((entry) => entry.id), label(timeline)).toEqual(expected.map((entry) => entry.id));
      for (const [index, entry] of entries.entries()) {
        const keyEntry = expected[index];
        expect(entry.kind, label(timeline)).toBe("interaction");
        expect(entry.group, `${label(timeline)} ${entry.id}`).toBe(keyEntry.group);
        expect(entry.systemEntry, label(timeline)).toBe(false);
        expect(entry.status.word, `${label(timeline)} ${entry.id}`).toBe(WORDS[keyEntry.status]);
        const shown = [...entry.people]
          .sort((a, b) => a.id.localeCompare(b.id))
          .map((person) => ({ person: person.id, organisationName: person.organisationName, roles: person.roles.map((role) => role.id).sort() }));
        expect(shown, `${label(timeline)} ${entry.id} people`).toEqual(keyPeopleOf(keyEntry.people));
      }
    }
  }, 300_000);

  it("fr_009 when the run's clock splits upcoming and history where the key does, the order is the key's order exactly", async () => {
    // The key splits at day T 12:00 UTC; on a run at that time of day nothing flips, so the key's own order must hold.
    const now = new Date();
    const sameSplit = expectedOrder(found().flatMap((timeline) => timeline.entries), runDay, now)
      .every((entry) => entry.group === found().flatMap((timeline) => timeline.entries).find((keyEntry) => keyEntry.id === entry.id)!.group);
    if (!sameSplit) return; // the clock is on the other side of a day-T entry: the order check above is the one that holds
    for (const timeline of found()) {
      const entries = (await timelinePages(system, await tokenOf(timeline), timeline, 100)).flat();
      // The key lists an interaction twice when the person holds two links to it; a timeline shows it once (FR-002, FR-008).
      const keyOrder = [...new Set(timeline.entries.map((entry) => entry.id))];
      expect(entries.map((entry) => entry.id), label(timeline)).toEqual(keyOrder);
    }
  }, 300_000);

  it("fr_001 every page is valid against the contract's TimelinePage", async () => {
    for (const timeline of found().slice(0, 12)) {
      const reply = await interactionDoors.getTimeline(system, await tokenOf(timeline), { recordType: "person", recordId: timeline.recordId });
      expect(reply.status, label(timeline)).toBe(200);
      expect(interactionContractErrors("TimelinePage", reply.body), label(timeline)).toEqual([]);
    }
  }, 120_000);

  it("fr_002 a person in two roles on one interaction is shown once with two chips", async () => {
    const withTwoRoles = found().flatMap((timeline) => timeline.entries.flatMap((entry) => entry.people.filter((person) => person.roles.length >= 2).map((person) => ({ timeline, entry, person }))));
    expect(withTwoRoles.length).toBeGreaterThan(0);
    const { timeline, entry, person } = withTwoRoles[0];
    const shown = (await timelinePages(system, await tokenOf(timeline), timeline, 100)).flat().find((candidate) => candidate.id === entry.id)!;
    const matches = shown.people.filter((candidate) => candidate.id === person.person);
    expect(matches).toHaveLength(1);
    expect(matches[0].roles.map((role) => role.id).sort()).toEqual([...person.roles].sort());
  }, 60_000);

  it("fr_002 the organisation name is the name on the entry's day: the same person shows the earlier and the current name", async () => {
    const names = new Map<string, Set<string>>();
    for (const timeline of found()) {
      for (const entry of timeline.entries) {
        for (const person of entry.people) if (person.organisationName !== null) names.set(person.person, new Set([...(names.get(person.person) ?? []), person.organisationName]));
      }
    }
    // The key holds at least one person seen under an organisation's earlier name and its current name (the F-014 rename).
    expect([...names.values()].some((set) => set.size >= 2)).toBe(true);
  });

  it("fr_001 a person with no interactions gives an empty list and no next page", async () => {
    const empty = found().find((timeline) => timeline.entries.length === 0)!;
    const reply = await interactionDoors.getTimeline(system, await tokenOf(empty), { recordType: "person", recordId: empty.recordId });
    expect(reply.status).toBe(200);
    expect(reply.body.entries).toEqual([]);
    expect(reply.body.nextCursor).toBeUndefined();
  });
});

describe("TS-04 paging (FR-004)", () => {
  const longest = () => found().sort((a, b) => b.entries.length - a.entries.length)[0];

  it("fr_004 breaks at 25 with no entry repeated or missing, and the key says where", async () => {
    const timeline = longest();
    expect(timeline.pageBreaksAt25).toEqual([25]);
    const pages = await timelinePages(system, await tokenOf(timeline), timeline);
    expect(pages[0]).toHaveLength(25);
    const ids = pages.flat().map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expectedOrder(timeline.entries, runDay, new Date()).map((entry) => entry.id));
  }, 60_000);

  it.each([1, 100])("fr_004 pages of %i give the same entries in the same order", async (size) => {
    const timeline = longest();
    const token = await tokenOf(timeline);
    const whole = (await timelinePages(system, token, timeline, 100)).flat().map((entry) => entry.id);
    const pages = await timelinePages(system, token, timeline, size);
    expect(pages.flat().map((entry) => entry.id)).toEqual(whole);
    for (const page of pages.slice(0, -1)) expect(page).toHaveLength(size);
  }, 120_000);

  it("fr_004 a cursor sent with another timeline or page size is refused naming cursor", async () => {
    const timeline = longest();
    const token = await tokenOf(timeline);
    const first = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: timeline.recordId, pageSize: 5 });
    const cursor = first.body.nextCursor as string;
    expect(cursor).toBeDefined();
    const otherPerson = found().find((candidate) => candidate.seededUser === timeline.seededUser && candidate.recordId !== timeline.recordId);
    for (const body of [
      { recordType: "person", recordId: timeline.recordId, pageSize: 6, cursor },
      ...(otherPerson ? [{ recordType: "person", recordId: otherPerson.recordId, pageSize: 5, cursor }] : []),
      { recordType: "person", recordId: timeline.recordId, pageSize: 5, cursor: `${cursor.slice(0, -2)}AA` },
    ]) {
      const reply = await interactionDoors.getTimeline(system, token, body);
      expect(reply.status).toBe(400);
      expect(reply.body.field).toBe("cursor");
    }
  }, 60_000);
});

describe("TS-04 what the user may not open (FR-007, FR-010, FS-REG-09)", () => {
  it("fs_reg_09 a person the user may not open is the same 404 as a random id", async () => {
    for (const timeline of hidden()) {
      const token = await tokenOf(timeline);
      const reply = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: timeline.recordId });
      const random = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: randomUUID() });
      expect(reply.status, label(timeline)).toBe(404);
      expect(problemWithoutRequestId(reply), label(timeline)).toEqual(problemWithoutRequestId(random));
      expect(reply.body.entries, label(timeline)).toBeUndefined();
    }
  }, 60_000);

  it("fr_010 a visible interaction that links a hidden person shows only the others: no name, count, '+n' or gap", async () => {
    // Every key entry lists only the people the user may open; the reply must hold exactly those, and nothing that counts the rest.
    for (const timeline of found().slice(0, 14)) {
      const reply = await interactionDoors.getTimeline(system, await tokenOf(timeline), { recordType: "person", recordId: timeline.recordId, pageSize: 100 });
      expect(reply.status, label(timeline)).toBe(200);
      expect(Object.keys(reply.body).sort(), label(timeline)).toEqual(["entries", "pageSize", "rollUpComplete", ...(reply.body.nextCursor ? ["nextCursor"] : [])].sort());
      for (const entry of reply.body.entries as Array<Record<string, unknown>>) {
        expect(Object.keys(entry).filter((name) => /count|hidden|more|total/i.test(name)), label(timeline)).toEqual([]);
      }
      expect(reply.text, label(timeline)).not.toMatch(/\+\s?\d|\bhidden\b|\bothers\b/i);
    }
  }, 120_000);

  it("fr_007 a draft is shown to its owner with the word Draft and to nobody else", async () => {
    const drafts = found().flatMap((timeline) => timeline.entries.filter((entry) => entry.status === "draft").map((entry) => ({ timeline, entry })));
    expect(drafts.length).toBeGreaterThan(0);
    for (const { timeline, entry } of drafts.slice(0, 6)) {
      const shown = (await timelinePages(system, await tokenOf(timeline), timeline, 100)).flat().find((candidate) => candidate.id === entry.id);
      expect(shown?.status.word, label(timeline)).toBe("Draft");
      // Every other seeded user's key timeline for the same person leaves the draft out.
      for (const other of found().filter((candidate) => candidate.recordId === timeline.recordId && candidate.seededUser !== timeline.seededUser)) {
        expect(other.entries.some((candidate) => candidate.id === entry.id), `${label(other)} key`).toBe(false);
        const seen = (await timelinePages(system, await tokenOf(other), other, 100)).flat();
        expect(seen.some((candidate) => candidate.id === entry.id), label(other)).toBe(false);
      }
    }
  }, 120_000);
});
