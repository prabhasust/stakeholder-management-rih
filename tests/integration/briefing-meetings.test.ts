// F-030 T026 (T-MEET-01 to T-MEET-04, T-TRACE-01 meeting part; FR-002, FR-003, FR-006, FR-026, FS-BRF-01, FS-CAP-02, FS-CAP-03, BRU-006,
// NFR-PRV-03, SC-009; Story 2): briefing from the caller's own upcoming meetings. The calendar is read only while F-018's switch is on
// AND the caller has matching on; the shipped switch is off, so a started system with no test switch must read no calendar at all.
// Every expected section, line and notice comes from the answer key (`BRF-MEETING-01` to `-04`), which the hub never reads (FR-027).
// Written before T027, so it fails until `meetings-door.ts` and the meeting subject exist.
//   T-MEET-01 switch off      T-MEET-02 own meetings only      T-MEET-03 not opted in
//   T-MEET-04 the union over matched invitees; invitees left out; an event gone or started
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { briefingKey, briefingPlan, counted, type KeyEntry } from "../support/briefing-pack";
import { callWithKey, generate, hubUserIdOf, packOf, replySourcesOf, type PackReply } from "../support/briefing-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import type { DoorReply } from "../helpers/record-doors";

const OPTED_IN = "evo-007-network-engager";
const NOT_OPTED_IN = "evo-006-network-engager";
const calendarOwners = () => (briefingPlan() as unknown as { calendarUsers: Record<string, { userKey: string; hubUserId: string }> }).calendarUsers;
const ownerId = (userKey: string): string => Object.values(calendarOwners()).find((owner) => owner.userKey === userKey)!.hubUserId;
const plannedMeetings = () => (briefingPlan() as unknown as { meetings: Array<{ subjectKey: string; subject: string }> }).meetings;
const subjectOf = (subjectKey: string): string => plannedMeetings().find((meeting) => meeting.subjectKey === subjectKey)!.subject;
const keyEntries = (subjectKey: string): KeyEntry[] => briefingKey().entries.filter((entry) => entry.subjectKey === subjectKey);

interface MeetingList { state: string; meetings: Array<{ eventId: string; subject: string; startsAt: string }> }
const calendarCalls = (system: StartedSystem): number => system.outlook.calendar.mock.requestLog(system.outlook.calendar.runId).length;
const listMeetings = (system: StartedSystem, token: string): Promise<DoorReply> => callWithKey(system, token, "GET", "/api/v1/briefings/meetings");
const generateMeeting = (system: StartedSystem, token: string, eventId: string, entry: KeyEntry): Promise<DoorReply> =>
  callWithKey(system, token, "POST", "/api/v1/briefings", { subject: { kind: "meeting", id: eventId }, timeFrame: entry.timeFrame, roleIds: entry.roleIds });
const tokenFor = (system: StartedSystem, userKey: string): Promise<string> => system.tokenFor(ownerId(userKey));
/** The event id of a planned meeting in its owner's calendar on the calendar mock: the id a caller gets from the list. */
function eventIdOf(system: StartedSystem, userKey: string, subjectKey: string): string {
  const found = system.outlook.calendar.mock.calendar(system.outlook.calendar.runId, ownerId(userKey)).find((event) => event.subject === subjectOf(subjectKey));
  expect(found, `${subjectKey} is in ${userKey}'s calendar`).toBeDefined();
  return found!.id;
}
const lineIdOf = (sectionId: string, templateId: string, sourceIds: string[]) =>
  createHash("sha256").update(`${sectionId}|${templateId}|${[...sourceIds].sort().join(",")}`).digest("hex").slice(0, 16);

describe("T-MEET-01 the shipped switch is off", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("fr_002 the list says switched-off with no meeting, and the calendar mock is not called, for any user", async () => {
    let asked = 0;
    for (const userKey of [OPTED_IN, NOT_OPTED_IN, "fiona-network-engager"]) {
      const token = userKey.startsWith("evo") ? await tokenFor(system, userKey) : await system.tokenFor(hubUserIdOf(userKey));
      const before = calendarCalls(system);
      const reply = await listMeetings(system, token);
      expect(reply.status, userKey).toBe(200);
      expect(reply.body as MeetingList, userKey).toEqual({ state: "switched-off", meetings: [] });
      expect(reply.headers["cache-control"]).toMatch(/no-store/);
      expect(calendarCalls(system) - before, `${userKey} calendar calls`).toBe(0);
      asked += 1;
    }
    expect(counted("users asked", asked)).toBe(3);
  }, 120_000);

  it("fr_002 a meeting pack is 404 not_found and nothing is read from the calendar", async () => {
    const entry = keyEntries("BRF-MEETING-01").find((candidate) => candidate.filterCase === "default")!;
    const before = calendarCalls(system);
    const reply = await generateMeeting(system, await tokenFor(system, OPTED_IN), eventIdOf(system, OPTED_IN, "BRF-MEETING-01"), entry);
    expect(reply.status).toBe(404);
    expect(calendarCalls(system) - before).toBe(0);
  }, 120_000);
});

// Pr feedback 1, ruling 1 (OI-F030-MEETING-BODY): even with F-018's calendar switch on and the user opted in, no calendar event is read
// while the owner has not decided what may be done with an event body.
describe("the meeting subject switch is off while F-018's calendar switch is on", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 300_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("fr_002 the list says switched-off with no meeting, and no calendar call is made", async () => {
    const before = calendarCalls(system);
    const reply = await listMeetings(system, await tokenFor(system, OPTED_IN));
    expect(reply.status).toBe(200);
    expect(reply.body as MeetingList).toEqual({ state: "switched-off", meetings: [] });
    expect(calendarCalls(system) - before).toBe(0);
  }, 120_000);

  it("fr_002 a meeting pack is 404 not_found, the same as a meeting that does not exist, and no calendar call is made", async () => {
    const entry = keyEntries("BRF-MEETING-01").find((candidate) => candidate.filterCase === "default")!;
    const before = calendarCalls(system);
    const real = await generateMeeting(system, await tokenFor(system, OPTED_IN), eventIdOf(system, OPTED_IN, "BRF-MEETING-01"), entry);
    const missing = await generateMeeting(system, await tokenFor(system, OPTED_IN), "no-such-event", entry);
    expect(real.status).toBe(404);
    expect(missing.status).toBe(404);
    expect(calendarCalls(system) - before).toBe(0);
  }, 120_000);
});

describe("with the test switches on", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true, briefingMeetingSubjectsTestSwitch: true }); }, 300_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  describe("T-MEET-02 a user's own meetings", () => {
    it("fr_002 lists the opted-in owner's planned meetings in the next 14 days, at most 50, none that is not in her own calendar", async () => {
      const reply = await listMeetings(system, await tokenFor(system, OPTED_IN));
      expect(reply.status).toBe(200);
      const list = reply.body as MeetingList;
      expect(list.state).toBe("listed");
      expect(list.meetings.length).toBeLessThanOrEqual(50);
      const subjects = list.meetings.map((meeting) => meeting.subject);
      for (const subjectKey of ["BRF-MEETING-01", "BRF-MEETING-03", "BRF-MEETING-04"]) expect(subjects, subjectKey).toContain(subjectOf(subjectKey));
      // Never another user's event: the second office's meeting is in the other owner's calendar only.
      expect(subjects).not.toContain(subjectOf("BRF-MEETING-02"));
      const own = new Set(system.outlook.calendar.mock.calendar(system.outlook.calendar.runId, ownerId(OPTED_IN)).map((event) => event.id));
      for (const meeting of list.meetings) expect(own.has(meeting.eventId), meeting.subject).toBe(true);
      // Only the three fields of the contract are in a meeting; no body, no address, no invitee.
      for (const meeting of list.meetings) expect(Object.keys(meeting).sort()).toEqual(["eventId", "startsAt", "subject"]);
    }, 120_000);

    it("fr_002 each listed meeting starts after now and within 14 days of it; a cancelled or started event is not listed", async () => {
      const list = (await listMeetings(system, await tokenFor(system, OPTED_IN))).body as MeetingList;
      const now = system.simulationNow.getTime();
      expect(counted("meetings listed", list.meetings.length)).toBeGreaterThan(0);
      for (const meeting of list.meetings) {
        const startsAt = Date.parse(meeting.startsAt);
        expect(startsAt, meeting.subject).toBeGreaterThan(now);
        expect(startsAt, meeting.subject).toBeLessThanOrEqual(now + 14 * 24 * 60 * 60 * 1000);
      }
    }, 120_000);
  });

  describe("T-MEET-03 a user who has not opted in", () => {
    it("fr_003 the list says not-opted-in with no meeting and the calendar mock is not called", async () => {
      const token = await tokenFor(system, NOT_OPTED_IN);
      const before = calendarCalls(system);
      const reply = await listMeetings(system, token);
      expect(reply.status).toBe(200);
      expect(reply.body as MeetingList).toEqual({ state: "not-opted-in", meetings: [] });
      expect(calendarCalls(system) - before).toBe(0);
    }, 120_000);

    it("fr_003 a meeting pack is 404 not_found and the calendar mock is not called", async () => {
      const entry = keyEntries("BRF-MEETING-02")[0];
      expect(entry.access).toBe("not-opted-in");
      const before = calendarCalls(system);
      const reply = await generateMeeting(system, await tokenFor(system, NOT_OPTED_IN), eventIdOf(system, NOT_OPTED_IN, "BRF-MEETING-02"), entry);
      expect(reply.status).toBe(404);
      expect(calendarCalls(system) - before).toBe(0);
    }, 120_000);
  });

  describe("T-MEET-04 the pack of a meeting", () => {
    it("fr_006 BRF-MEETING-01, both filter cases: the union over its matched invitees, as the key says", async () => {
      const token = await tokenFor(system, OPTED_IN);
      const eventId = eventIdOf(system, OPTED_IN, "BRF-MEETING-01");
      let checked = 0;
      for (const entry of keyEntries("BRF-MEETING-01")) {
        const reply = await generateMeeting(system, token, eventId, entry);
        expect(reply.status, `${entry.filterCase}: ${reply.text.slice(0, 200)}`).toBe(200);
        const pack = packOf(reply) as PackReply;
        expect(pack.subject.kind).toBe("meeting");
        expect(pack.subject.title).toBe(subjectOf("BRF-MEETING-01"));
        for (const keySection of entry.sections) {
          const section = pack.sections.find((candidate) => candidate.id === keySection.id)!;
          expect(section.noneRecorded, `${entry.filterCase} ${keySection.id}`).toBe(keySection.noneRecorded);
          expect(section.notShown, `${entry.filterCase} ${keySection.id}`).toBe(keySection.notShown);
          expect(replySourcesOf(section), `${entry.filterCase} ${keySection.id} sources`).toEqual(keySection.lines.map((line) => line.sourceIds));
          expect(section.lines.map((line) => line.lineId)).toEqual(keySection.lines.map((line) => lineIdOf(keySection.id, line.templateId, line.sourceIds)));
          checked += section.lines.length;
        }
        expect(pack.notices.sort()).toEqual([...entry.interimNotices].sort());
        // A record two invitees are both linked to is on a section once.
        for (const section of pack.sections.filter((candidate) => ["recent-interactions", "key-contacts", "current-issues", "risks", "open-commitments"].includes(candidate.id))) {
          const first = section.lines.map((line) => line.citations[0]?.recordId);
          expect(new Set(first).size, `${entry.filterCase} ${section.id} lists a record once`).toBe(first.length);
        }
      }
      expect(counted("meeting lines checked", checked)).toBeGreaterThan(20);
    }, 180_000);

    it.each(["BRF-MEETING-03", "BRF-MEETING-04"])("fr_003 %s: invitees that match no person leave every section 'None recorded' and the notice some-invitees-not-covered, and nothing more", async (subjectKey) => {
      // 03: an address no person has. 04: one unverified person and one address shared by two people; both are left out, never guessed.
      const token = await tokenFor(system, OPTED_IN);
      const eventId = eventIdOf(system, OPTED_IN, subjectKey);
      for (const entry of keyEntries(subjectKey)) {
        const reply = await generateMeeting(system, token, eventId, entry);
        expect(reply.status, `${subjectKey} ${entry.filterCase}`).toBe(200);
        const pack = packOf(reply);
        expect(pack.sections.every((section) => section.lines.length === 0 && section.noneRecorded), `${subjectKey} ${entry.filterCase} every section is none recorded`).toBe(true);
        expect(pack.notices, subjectKey).toEqual(entry.interimNotices);
        expect(pack.notices).toContain("some-invitees-not-covered");
        // No hint that a match exists: no invitee's name, address or count in the reply.
        expect(reply.text).not.toMatch(/@/);
        expect(reply.text).not.toMatch(/matched|unverified|shared/i);
      }
    }, 180_000);

    it("fr_002 an event that is gone, cancelled or already started is 404 not_found", async () => {
      const token = await tokenFor(system, OPTED_IN);
      const entry = keyEntries("BRF-MEETING-01").find((candidate) => candidate.filterCase === "default")!;
      const eventId = eventIdOf(system, OPTED_IN, "BRF-MEETING-01");
      expect((await generateMeeting(system, token, "AAMkAGnotAnEvent", entry)).status, "a made-up event").toBe(404);
      // Each change is undone by hand: resetMocks() would rotate the identity keys and the token above would stop working.
      const original = system.outlook.calendar.mock.calendar(system.outlook.calendar.runId, ownerId(OPTED_IN)).find((event) => event.id === eventId)!;
      const originalStart = { ...original.start };
      try {
        system.changeCalendarEvent(ownerId(OPTED_IN), eventId, (event) => { event.isCancelled = true; });
        expect((await generateMeeting(system, token, eventId, entry)).status, "cancelled").toBe(404);
      } finally {
        system.changeCalendarEvent(ownerId(OPTED_IN), eventId, (event) => { event.isCancelled = false; });
      }
      try {
        system.changeCalendarEvent(ownerId(OPTED_IN), eventId, (event) => {
          event.start = { dateTime: new Date(system.simulationNow.getTime() - 60 * 60 * 1000).toISOString().replace("Z", ""), timeZone: event.start.timeZone };
        });
        expect((await generateMeeting(system, token, eventId, entry)).status, "started").toBe(404);
      } finally {
        system.changeCalendarEvent(ownerId(OPTED_IN), eventId, (event) => { event.start = originalStart; });
      }
    }, 240_000);

    it("fr_026 one request id is on every hop: the calendar mock saw the one sent", async () => {
      const token = await tokenFor(system, OPTED_IN);
      const entry = keyEntries("BRF-MEETING-01").find((candidate) => candidate.filterCase === "default")!;
      const requestId = crypto.randomUUID();
      const reply = await generate(system, token, { ...entry, subjectId: eventIdOf(system, OPTED_IN, "BRF-MEETING-01") }, requestId);
      expect(reply.status).toBe(200);
      expect(reply.headers["x-request-id"]).toBe(requestId);
      expect(JSON.stringify(system.outlook.calendar.mock.requestLog(system.outlook.calendar.runId))).toContain(requestId);
    }, 120_000);
  });
});
