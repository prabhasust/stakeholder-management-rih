// Saving a meeting under the interim of DEC-F018-05 (TS-09; FR-010, FR-038, FS-CAP-05, SYN-MSY-11): only an opted-in user's own
// ended, unmarked meeting is saved, with one read of that one event; anything else stores nothing.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { toCalendarEvent, type GraphEvent } from "../../connectors/outlook-calendar/mapping";
import { createSuccessResult } from "../../connectors/shared/result";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { saveMeeting as saveMeetingToInbox } from "../../services/bff/src/capture/save-to-inbox";
import type { UserCalendar } from "../../services/bff/src/outlook/calendar-gateway";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { calendarRequests, captureUserOn, firstOf, storedItemsOf } from "../support/capture-calls";
import { readerAs } from "../support/capture-reader";
import { caseOf, eventsOf, optedIn } from "../support/capture-pack-seeds";
import { startRegisterStoreHarness } from "../support/register-store-harness";

const refusalOf = (field: string, detail: string) => ({ field, detail });

describe("TS-09 with calendar matching switched on", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);
  beforeEach(() => { system.records.reset(); });

  /** Saves one meeting and counts the calendar reads that save made. */
  async function saveMeeting(userId: string, reference: string) {
    const user = await captureUserOn(system, userId);
    const before = calendarRequests(system).length;
    const reply = await user.save(reference, "calendar-event");
    const reads = calendarRequests(system).slice(before).map((entry) => entry.operation);
    return { reply, reads };
  }

  const eventItems = (userId: string, reference: string) => storedItemsOf(system, userId).filter((row) => row.srih_sourcereference === reference);

  it("fr_038 an opted-in user saves a meeting with one read of that event", async () => {
    const { userId, reference } = firstOf("CAP-C14");
    expect(optedIn(userId)).toBe(true);
    const { reply, reads } = await saveMeeting(userId, reference);
    expect(reply.status, reply.text).toBe(201);
    expect(reads).toEqual(["getEvent"]);
    expect(eventItems(userId, reference)).toEqual([expect.objectContaining({ srih_sourcetype: "calendar-event", srih_status: "new" })]);
    const second = await saveMeeting(userId, reference);
    expect(second.reply.body).toEqual({ outcome: "already_saved", itemId: reply.body.itemId });
  });

  it("fr_038 CAP-C11 a user who is not opted in is told so, and no calendar is read", async () => {
    const { userId, reference } = firstOf("CAP-C11");
    expect(optedIn(userId)).toBe(false);
    const { reply, reads } = await saveMeeting(userId, reference);
    expect(reply.status, reply.text).toBe(409);
    expect(reply.body).toMatchObject(refusalOf("calendar_matching_off", "To save meetings, turn on calendar matching on your profile page."));
    expect(reads).toEqual([]);
    expect(eventItems(userId, reference)).toEqual([]);
  });

  it.each([["private", 0], ["confidential", 1], ["personal", 2]])("fr_010 a %s meeting (CAP-C15) is never saved", async (_marking, index) => {
    const { userId } = firstOf("CAP-C15");
    const reference = caseOf("CAP-C15").sourceRefs![index];
    const { reply } = await saveMeeting(userId, reference);
    expect(reply.status, reply.text).toBe(404);
    expect(reply.body).toMatchObject(refusalOf(
      "meeting_not_saved", "This meeting could not be saved from your calendar. Private meetings are never saved.",
    ));
    expect(eventItems(userId, reference)).toEqual([]);
  });

  it("fr_038 CAP-C22 a cancelled meeting is not saved", async () => {
    const { userId, reference } = firstOf("CAP-C22");
    const { reply } = await saveMeeting(userId, reference);
    expect(reply.status, reply.text).toBe(409);
    expect(reply.body).toMatchObject(refusalOf("meeting_cancelled", "This meeting was cancelled, so it was not saved."));
    expect(eventItems(userId, reference)).toEqual([]);
  });

  it("fr_038 CAP-C16 a meeting matching already offered, or already confirmed, is not saved twice", async () => {
    const [first, second] = caseOf("CAP-C16").users.map((user) => user.userId);
    const [firstReference, secondReference] = caseOf("CAP-C16").sourceRefs!;
    const confirmed = await saveMeeting(first, firstReference);
    expect(confirmed.reply.body).toEqual({ outcome: "already_confirmed", interactionId: expect.any(String) });
    const waiting = await saveMeeting(second, secondReference);
    expect(waiting.reply.body).toEqual({ outcome: "already_saved", itemId: eventItems(second, secondReference)[0].srih_captureitemid });
    expect(eventItems(second, secondReference)).toHaveLength(1);
  });
});

// The pack holds no meeting still to come, so this asks the save itself, with its clock set before the end of the
// pack's CAP-C14 meeting.
describe("TS-09 a meeting that has not ended", () => {
  it("fr_038 is not saved: one minute before its end it is refused meeting_not_ended", async () => {
    const harness = await startRegisterStoreHarness();
    try {
      const { userId, reference } = firstOf("CAP-C14");
      const user = seededUsers().find((seeded) => seeded.hubUserId === userId)!;
      const event = toCalendarEvent(eventsOf("CAP-C14")[0].event as unknown as GraphEvent);
      const before = new Date(Date.parse(`${event.end.dateTime.slice(0, 19)}Z`) - 60_000);
      const outcome = await saveMeetingToInbox({
        reader: readerAs(harness, user), now: before, userAddress: "synthetic.user@evo-sim.example", matchingSwitchedOn: true,
        calendar: { readEvent: async () => createSuccessResult({ operation: "readEvent", value: event }) } as unknown as UserCalendar,
      }, reference);
      expect(outcome).toEqual({ kind: "refused", reason: "meeting_not_ended" });
    } finally {
      await harness.close();
    }
  });
});

describe("TS-09 as shipped, with calendar matching not switched on", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("fr_038 a meeting save is not available, and no calendar is read", async () => {
    const { userId, reference } = firstOf("CAP-C14");
    const before = storedItemsOf(system, userId).length;
    const reply = await (await captureUserOn(system, userId)).save(reference, "calendar-event");
    expect(reply.status, reply.text).toBe(409);
    expect(reply.body).toMatchObject(refusalOf("meeting_save_not_available", "Saving meetings is not switched on yet."));
    expect(calendarRequests(system)).toEqual([]);
    expect(storedItemsOf(system, userId)).toHaveLength(before);
  });
});
