// Which meetings are offered (TS-15; FR-008, FR-010; IT-08, IT-104; SC-003), by the capture answer key: never a
// private, declined, cancelled or unmatched meeting; each series occurrence on its own; a rescheduled one at its new
// end; and a mark when an offered meeting is cancelled later. Also the cap of 20 cancellation re-reads (FR-012).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CalendarEvent } from "../../connectors/outlook-calendar/port";
import { createSuccessResult } from "../../connectors/shared/result";
import { canberraDayOf } from "../../services/bff/src/register/organisation-change";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  calendarAs, ENGAGER01, itemsFor, matchingAs, meetingOf, originOf, rateRows,
} from "../support/capture-matching";
import { eventsOf } from "../support/capture-pack-seeds";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const everyMeetingOf = (caseId: string, userId = ENGAGER01) =>
  eventsOf(caseId).filter((entry) => entry.owner === userId).map((entry) => entry.event.id);
const fieldsOf = (row: Record<string, unknown>) =>
  JSON.parse(String(row.srih_proposedsummaryandfields)) as { endsAt: string; storedMarks: string[] };
const OFFERED = ["CAP-C14", "CAP-C23", "CAP-C24", "CAP-C25"];

describe("TS-15 what a first run offers", () => {
  beforeAll(async () => {
    system.records.reset();
    // So an internal attendee is a known person: knowing a colleague must not make a meeting count.
    await system.runInternalPeopleSync();
    expect(await matchingAs(system, ENGAGER01).run()).toMatchObject({ kind: "ran", state: "ran" });
  }, 60_000);

  it.each(OFFERED)("fr_008 %s: each meeting is offered once, as matched, with one rate record on its Canberra end day", (caseId) => {
    const meetings = everyMeetingOf(caseId);
    expect(meetings.length).toBeGreaterThan(0);
    for (const reference of meetings) {
      const items = itemsFor(system, ENGAGER01, reference);
      expect(items, reference).toHaveLength(1);
      expect(items[0]).toMatchObject({ srih_status: "new", srih_sourcetype: "calendar-event" });
      expect(originOf(items[0])).toBe("matched");
      const rates = rateRows(system, ENGAGER01).filter((row) => row.srih_captureitem === items[0].srih_captureitemid);
      expect(rates).toEqual([expect.objectContaining({
        srih_confirmed: false, srih_countedon: canberraDayOf(new Date(fieldsOf(items[0]).endsAt)),
      })]);
    }
  });

  it.each([
    ["CAP-C15", "private, confidential and personal"], ["CAP-C18", "declined by the user"],
    ["CAP-C20", "no external attendee"], ["CAP-C21", "only a person the user may not open"], ["CAP-C22", "cancelled"],
  ])("fr_008 %s (%s) is not offered", (caseId) => {
    for (const reference of everyMeetingOf(caseId)) expect(itemsFor(system, ENGAGER01, reference), reference).toEqual([]);
  });

  it("fr_008 a meeting that ended before the current opt-in is not offered (CAP-C19)", async () => {
    const owner = eventsOf("CAP-C19")[0].owner;
    await matchingAs(system, owner).run();
    expect(itemsFor(system, owner, meetingOf("CAP-C19", owner))).toEqual([]);
  });

  it("fr_010 a rescheduled meeting carries its new end", async () => {
    const reference = meetingOf("CAP-C23");
    const read = await calendarAs(system, ENGAGER01).readEvent({ eventRef: reference, optInState: "opted_in" });
    if (read.status === "failure") throw new Error("The rescheduled meeting could not be read.");
    expect(fieldsOf(itemsFor(system, ENGAGER01, reference)[0]).endsAt.slice(0, 19)).toBe(read.value.end.dateTime.slice(0, 19));
  });

  it("fr_010 an offered meeting that is cancelled later is marked, and not offered again", async () => {
    const reference = meetingOf("CAP-C23");
    system.changeCalendarEvent(ENGAGER01, reference, (event) => { event.isCancelled = true; });
    expect(await matchingAs(system, ENGAGER01).run()).toMatchObject({ offered: 0 });
    const items = itemsFor(system, ENGAGER01, reference);
    expect(items).toHaveLength(1);
    expect(fieldsOf(items[0]).storedMarks).toEqual(["meeting_cancelled"]);
  });
});

describe("TS-15 who has to be on the meeting", () => {
  beforeAll(async () => {
    system.records.reset();
    system.changeCalendarEvent(ENGAGER01, meetingOf("CAP-C25"), (event) => {
      for (const attendee of event.attendees ?? []) attendee.status = { response: "declined" };
    });
    system.changeCalendarEvent(ENGAGER01, meetingOf("CAP-C14"), (event) => {
      event.attendees = [{ status:{ response: "accepted" }, emailAddress: { name: "Nobody Known", address: "nobody.known@gov-sim.example" } }];
    });
    await matchingAs(system, ENGAGER01).run();
  }, 60_000);

  it("fr_008 a meeting whose only matching attendees declined is not offered", () => {
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C25"))).toEqual([]);
  });

  it("fr_008 a meeting with nobody the hub knows is not offered", () => {
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C14"))).toEqual([]);
  });
});

describe("TS-15 cancellations are looked for a bounded number of times", () => {
  it("fr_012 with 21 waiting matched meetings from the last week, one run reads 20 of them again", async () => {
    system.records.reset();
    const real = calendarAs(system, ENGAGER01);
    const read = await real.readEvent({ eventRef: meetingOf("CAP-C24"), optInState: "opted_in" });
    if (read.status === "failure") throw new Error("The pack meeting could not be read.");
    // One pack meeting repeated past the limit, ended an hour ago.
    const ended = new Date(Date.now() - 60 * 60_000).toISOString().slice(0, 19);
    const copies: CalendarEvent[] = Array.from({ length: 21 }, (_, number) => ({
      ...read.value, eventRef: `${read.value.eventRef}-${number}`, sharedIdentity: `${read.value.sharedIdentity}-${number}`,
      start: { dateTime: ended, timeZone: "UTC" }, end: { dateTime: ended, timeZone: "UTC" },
    }));
    let listed = copies;
    let reReads = 0;
    const calendar = {
      ...real,
      listEvents: async () => createSuccessResult({
        operation: "listEvents", value: { events: listed, skippedCount: 0, rejectedCount: 0, nextCursor: null },
      }),
      readEvent: async () => { reReads += 1; return read; },
    };
    const mine = matchingAs(system, ENGAGER01);
    expect(await mine.run({ calendar })).toMatchObject({ offered: 21 });
    listed = [];
    reReads = 0;
    await mine.run({ calendar });
    expect(reReads).toBe(20);
  });
});
