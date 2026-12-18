// CalendarPort 1.1.0 (TS-46, TS-37 calendar part; FR-020, FR-033, SIM-CON-08, SIM-MCK-05; CR-F018-03 part A):
// every event carries the meeting's shared identity, taken from Graph `iCalUId`. Nothing else of the port changes.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CalendarEvent } from "../../connectors/outlook-calendar/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { seededUsers } from "../../data/synthetic/seeded-users";
import {
  ANCHOR, CAST_TO_HUB_USER, calendarRecords, calendarStoreOf, graphIdOf, inviteFor, playOnCalendar, startOutlookHarness,
  type OutlookHarness,
} from "../helpers/outlook-harness";
import { ok } from "../support/records-model-fixtures";
import type { SeedRecord } from "../support/outlook-seed-files";

const DAY = 24 * 60 * 60 * 1000;
const window = { start: new Date(ANCHOR.getTime() - 15 * DAY).toISOString(), end: new Date(ANCHOR.getTime() + 15 * DAY).toISOString() };

// Two engagers, because the calendar mock gives a played invite to engagers only.
const engagerIds = new Set(seededUsers().filter((user) => user.roles.includes("engager")).map((user) => user.hubUserId));
const [FIRST, SECOND] = Object.entries(CAST_TO_HUB_USER).filter(([, hubUser]) => engagerIds.has(hubUser));
const owner = FIRST[1];

const seededWith = (marking: string) =>
  calendarRecords().find((record) => record.ownerUserId === owner && record.mockSeedForm.privacyMarking === marking) as SeedRecord;
const openEvent = seededWith("none");

let harness: OutlookHarness;
beforeEach(async () => { harness = await startOutlookHarness(); });
afterEach(async () => {
  vi.useRealTimers();
  await harness.close();
});

const list = (user: string) =>
  harness.calendarConnector.listEvents(harness.asOnCalendar(user), { window, optInState: "opted_in", pageSize: 100 });
const read = (user: string, eventRef: string) =>
  harness.calendarConnector.readEvent(harness.asOnCalendar(user), { eventRef, optInState: "opted_in" });
const categoryOf = (result: ConnectorResult<unknown>) => (result.status === "failure" ? result.error.category : "success");

/** Plays one meeting that both engagers are invited to. */
function inviteBoth(meetingId: string): void {
  const invite = inviteFor(FIRST[0], meetingId, ANCHOR);
  invite.people.push({ role: "attendee", personId: SECOND[0], address: `${SECOND[0].toLowerCase()}@evo-sim.example` });
  playOnCalendar(harness, invite);
}

const copyOf = async (user: string, meetingId: string): Promise<CalendarEvent> => {
  const found = ok(await list(user)).events.find((event) => event.subject === `Synthetic meeting ${meetingId}`);
  if (!found) throw new Error(`${user} holds no copy of ${meetingId}.`);
  return found;
};

describe("TS-46 the shared identity (FR-020)", () => {
  it("fr_020 is the same in every attendee's copy, from listEvents and from readEvent", async () => {
    inviteBoth("MTG-SHARED");
    const mine = await copyOf(owner, "MTG-SHARED");
    const theirs = await copyOf(SECOND[1], "MTG-SHARED");
    expect(mine.eventRef).not.toBe(theirs.eventRef);
    expect(mine.sharedIdentity).toEqual(expect.any(String));
    expect(theirs.sharedIdentity).toBe(mine.sharedIdentity);
    expect(ok(await read(owner, mine.eventRef)).sharedIdentity).toBe(mine.sharedIdentity);
  });

  it("fr_020 differs from one meeting to another", async () => {
    inviteBoth("MTG-ONE");
    inviteBoth("MTG-TWO");
    expect((await copyOf(owner, "MTG-ONE")).sharedIdentity).not.toBe((await copyOf(owner, "MTG-TWO")).sharedIdentity);
  });

  it("fr_020 is read from iCalUId, so two occurrences of one series differ", async () => {
    const seriesRef = "AAMkAD-SERIES-1";
    const identities: Array<string | null> = [];
    for (const occurrence of ["synthetic-uid-week-1", "synthetic-uid-week-2"]) {
      calendarStoreOf(harness).changeEvent(owner, graphIdOf(openEvent), (held) => Object.assign(held, { seriesMasterId: seriesRef, iCalUId: occurrence }));
      identities.push(ok(await read(owner, graphIdOf(openEvent))).sharedIdentity);
    }
    expect(identities).toEqual(["synthetic-uid-week-1", "synthetic-uid-week-2"]);
  });

  it("fr_020 is null when Graph sends none", async () => {
    calendarStoreOf(harness).changeEvent(owner, graphIdOf(openEvent), (held) => { delete (held as unknown as Record<string, unknown>).iCalUId; });
    expect(ok(await read(owner, graphIdOf(openEvent))).sharedIdentity).toBeNull();
  });
});

describe("TS-46 what 1.1.0 leaves unchanged", () => {
  it.each([undefined, "opted_out"] as const)("fr_033 opt-in %s is still refused, and no calendar request is made", async (optInState) => {
    const result = await harness.calendarConnector.readEvent(harness.asOnCalendar(owner), { eventRef: graphIdOf(openEvent), optInState });
    expect(result.status === "failure" && [result.error.category, result.error.ruleId]).toEqual(["forbidden", "opted_out"]);
    expect(harness.calendarLog()).toEqual([]);
  });

  it("fr_033 a privacy-marked event is still skipped by the list and not found by the read", async () => {
    const marked = calendarRecords().find((record) => record.mockSeedForm.privacyMarking === "private") as SeedRecord;
    const page = ok(await list(marked.ownerUserId));
    expect(page.skippedCount).toBeGreaterThan(0);
    expect(page.events.map((event) => event.eventRef)).not.toContain(graphIdOf(marked));
    expect(categoryOf(await read(marked.ownerUserId, graphIdOf(marked)))).toBe("not_found");
  });

  it("dec_f018_05 there is no readChosenEvent", () => {
    expect(harness.calendarConnector.capabilities()).not.toContain("readChosenEvent");
    expect(harness.calendarConnector).not.toHaveProperty("readChosenEvent");
  });
});

// Throttled, slow and down are given at the connector's edge with faked timers, as outlook-faults.test.ts does.
const graphError = (status: number) => ({
  status, bytes: Buffer.alloc(0), headers: { "content-type": "application/json", "retry-after": "1" },
  body: { error: { code: "SyntheticFault", message: "Synthetic fault." } },
});
const slowReply = () => new Promise((resolve) => setTimeout(() => resolve({ status: 200, headers: {}, bytes: Buffer.alloc(0), body: undefined }), 10_000));

const OPERATIONS = [
  ["listEvents", () => list(owner)],
  ["readEvent", () => read(owner, graphIdOf(openEvent))],
] as const;

describe.each(OPERATIONS)("SIM-MCK-05 %s under the five fault modes", (name, call) => {
  it.each([
    ["down", () => graphError(503), "unavailable"],
    ["throttled", () => graphError(429), "throttled"],
    ["slow", slowReply, "timeout"],
  ] as const)("%s", async (_mode, reply, category) => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    harness.onSend = reply;
    const calling: Promise<ConnectorResult<unknown>> = call();
    await vi.advanceTimersByTimeAsync(31_000);
    expect(categoryOf(await calling)).toBe(category);
  });

  it("bad data: nothing malformed is passed on", async () => {
    harness.manager.setFault(harness.calendar.run.runId, "bad_data");
    const result: ConnectorResult<unknown> = await call();
    // A list keeps its good events and counts the bad one; a single read has nothing good to give.
    if (name === "listEvents") expect(ok(result)).toMatchObject({ rejectedCount: 1 });
    else expect(categoryOf(result)).toBe("bad_data");
  });

  it("duplicate: the same events, each once, as with no fault", async () => {
    const normal: unknown = ok(await (call() as Promise<ConnectorResult<unknown>>));
    harness.manager.setFault(harness.calendar.run.runId, "duplicate");
    expect(ok(await (call() as Promise<ConnectorResult<unknown>>))).toEqual(normal);
  });
});
