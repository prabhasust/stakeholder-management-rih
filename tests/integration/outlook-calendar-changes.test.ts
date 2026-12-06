// F-017 T028 (T-CHG-01, T-CHG-02, T-CHG-03 connector part, T-CHG-04, T-PRV-01 change part, T-ACC-04 and T-CAN-01
// change-read part; FR-006, FR-009, FR-013): `readChanges` from a point the caller holds returns each change once,
// never a privacy-marked event, and only the signed-in user's own events.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CallContext, ChangePage, EventChange, EventWindow } from "../../connectors/outlook-calendar/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { OutlookAnswerKeyEntry } from "../../data/synthetic/outlook-answer-key";
import {
  ANCHOR, CAST_TO_HUB_USER, calendarRecords, calendarStoreOf, graphIdOf, inviteFor, playOnCalendar, rescheduleOf, startOutlookHarness,
  type OutlookHarness,
} from "../helpers/outlook-harness";
import { packItemIdOf, readJson, type SeedRecord } from "../support/outlook-seed-files";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const owner = CAST_TO_HUB_USER["EVO-001"];
/** An invented delta value, never issued by the mock (named, so the F-001 scan does not read it as a token). */
const INVENTED_DELTA = "abc";
const records = calendarRecords();
const privateEvent = records.find((record) => record.itemId.startsWith("CAL-PRIVATE-001-")) as SeedRecord;
const window: EventWindow = { start: new Date(ANCHOR.getTime() - 2 * DAY).toISOString(), end: new Date(ANCHOR.getTime() + 2 * DAY).toISOString() };
const instant = (value: unknown) => Date.parse(`${(value as { dateTime: string }).dateTime.slice(0, 19)}Z`);
const windowAround = (record: SeedRecord): EventWindow => ({
  start: new Date(instant(record.realInterfaceForm.start) - DAY).toISOString(),
  end: new Date(instant(record.realInterfaceForm.end) + DAY).toISOString(),
});
const answerKey = readJson<Array<Partial<OutlookAnswerKeyEntry>>>("data/synthetic/answer-key/answer-key.json");
const entriesWith = (testId: string) => answerKey.filter((entry): entry is OutlookAnswerKeyEntry =>
  (entry.seededBackends ?? []).includes("SYS-021") && (entry.connectorTests ?? []).some((test) => test.testId === testId));
const canaryPhrases = new Map(readJson<{ canaries: Array<{ itemId: string; phrase: string }> }>("data/synthetic/generated/plants.json").canaries
  .map((canary) => [canary.itemId, canary.phrase]));

let harness: OutlookHarness;
beforeAll(async () => { harness = await startOutlookHarness(); });
afterAll(async () => { await harness.close(); });

function valueOf<T>(result: ConnectorResult<T>): T {
  if (result.status !== "success") throw new Error(`Expected success, got ${result.error.category} ${result.error.ruleId ?? ""}`);
  return result.value;
}

/** Reads every page of one change read, and returns the changes and the point to read from next. */
async function readAllChanges(context: () => CallContext, changePoint: string | null, readWindow: EventWindow = window): Promise<ChangePage> {
  const all: ChangePage = { changes: [], skippedCount: 0, rejectedCount: 0, nextChangePoint: null, nextCursor: null };
  let cursor: string | undefined;
  do {
    const page = valueOf(await harness.calendarConnector.readChanges(context(), { window: changePoint === null ? readWindow : undefined, changePoint, optInState: "opted_in", cursor }));
    all.changes.push(...page.changes);
    all.skippedCount += page.skippedCount;
    all.rejectedCount += page.rejectedCount;
    all.nextChangePoint = page.nextChangePoint;
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return all;
}

const asOwner = () => harness.asOnCalendar(owner);
const idOfMeeting = (meetingId: string) => harness.calendar.mock.calendar(harness.calendar.run.runId, owner)
  .find((event) => event.subject === `Synthetic meeting ${meetingId}`)?.id as string;
const byRef = (changes: EventChange[]) => new Map(changes.map((change) => [change.eventRef, change]));

describe("T-CHG-01 changes since a point", () => {
  it("returns exactly the new, rescheduled, cancelled and deleted events once, never a privacy-marked one, and a new point", async () => {
    for (const meeting of ["CHG-MOVE", "CHG-CANCEL", "CHG-DELETE"]) {
      expect((await playOnCalendar(harness, inviteFor("EVO-001", meeting, new Date(ANCHOR.getTime() - 5 * HOUR)))).status).toBe(202);
    }
    const first = await readAllChanges(asOwner, null);
    expect(first.nextChangePoint).not.toBeNull();
    expect(first.changes.every((change) => change.changeType === "created")).toBe(true);

    expect((await playOnCalendar(harness, inviteFor("EVO-001", "CHG-NEW", new Date(ANCHOR.getTime() - HOUR)))).status).toBe(202);
    expect((await playOnCalendar(harness, rescheduleOf("CHG-MOVE", new Date(ANCHOR.getTime() - 3 * HOUR)))).status).toBe(202);
    const store = calendarStoreOf(harness);
    store.changeEvent(owner, idOfMeeting("CHG-CANCEL"), (held) => { held.isCancelled = true; });
    expect(await harness.calendar.mock.removeEvent(harness.calendar.run.runId, owner, idOfMeeting("CHG-DELETE"))).toBe(true);
    // A privacy-marked event changed in between gives nothing.
    store.changeEvent(owner, graphIdOf(privateEvent), (held) => { held.subject = `${held.subject} (moved)`; });

    const second = await readAllChanges(asOwner, first.nextChangePoint);
    const changes = byRef(second.changes);
    expect(second.changes).toHaveLength(4);
    expect(changes.get(idOfMeeting("CHG-NEW"))?.event?.subject).toBe("Synthetic meeting CHG-NEW");
    expect(changes.get(idOfMeeting("CHG-MOVE"))?.event?.start.dateTime).toMatch(/T21:00:00/);
    expect(changes.get(idOfMeeting("CHG-CANCEL"))).toMatchObject({ changeType: "updated", event: { isCancelled: true } });
    const deleted = second.changes.find((change) => change.changeType === "removed");
    expect(deleted).toEqual({ changeType: "removed", eventRef: expect.stringContaining("CHG-DELETE"), event: null });
    expect(changes.has(graphIdOf(privateEvent))).toBe(false);
    expect(second.skippedCount).toBe(1);
    expect(second.nextChangePoint).not.toBeNull();
    expect(second.nextChangePoint).not.toBe(first.nextChangePoint);
  });

  it("returns an event sent twice in duplicate mode once", async () => {
    const point = (await readAllChanges(asOwner, null)).nextChangePoint;
    expect((await playOnCalendar(harness, inviteFor("EVO-001", "CHG-DUPLICATE", new Date(ANCHOR.getTime() - 2 * HOUR)))).status).toBe(202);
    harness.manager.setFault(harness.calendar.run.runId, "duplicate");
    try {
      const page = await readAllChanges(asOwner, point);
      expect(page.changes.filter((change) => change.eventRef === idOfMeeting("CHG-DUPLICATE"))).toHaveLength(1);
    } finally {
      harness.manager.setFault(harness.calendar.run.runId, "none");
    }
  });
});

describe("T-CHG-02 delta token expired", () => {
  it("turns a 410 SyncStateNotFound into bad_data delta_expired, with no changes and no point", async () => {
    const point = (await readAllChanges(asOwner, null)).nextChangePoint;
    harness.onSend = (request) => (request.path.endsWith("/delta")
      ? { status: 410, headers: { "content-type": "application/json" }, bytes: Buffer.alloc(0), body: { error: { code: "SyncStateNotFound", message: "The delta token is not known." } } }
      : undefined);
    try {
      const result = await harness.calendarConnector.readChanges(asOwner(), { changePoint: point, optInState: "opted_in" });
      expect(result.status).toBe("failure");
      if (result.status === "failure") expect(result.error).toMatchObject({ category: "bad_data", ruleId: "delta_expired" });
      expect("value" in result).toBe(false);
    } finally {
      harness.onSend = undefined;
    }
  });
});

describe("T-CHG-03 bad change points (connector part)", () => {
  it("refuses a change point that is not one, or names another window, before any request", async () => {
    const point = (await readAllChanges(asOwner, null)).nextChangePoint as string;
    const otherWindow = { start: window.start, end: new Date(Date.parse(window.end) + HOUR).toISOString() };
    const before = harness.calendarLog().length;
    for (const input of [
      { changePoint: "not base64url!" },
      { changePoint: "a".repeat(2_049) },
      { changePoint: Buffer.from(JSON.stringify({ deltaToken: INVENTED_DELTA }), "utf8").toString("base64url") },
      { changePoint: point, window: otherWindow },
    ]) {
      const result = await harness.calendarConnector.readChanges(asOwner(), { ...input, optInState: "opted_in" });
      expect(result.status === "failure" && result.error).toMatchObject({ category: "bad_data", ruleId: "change_point_invalid" });
    }
    expect(harness.calendarLog().length).toBe(before);
  });
});

describe("T-CHG-04 down and back", () => {
  it("returns every change made while the mock was down once, when it is back", async () => {
    const point = (await readAllChanges(asOwner, null)).nextChangePoint;
    harness.manager.setFault(harness.calendar.run.runId, "down");
    try {
      expect((await playOnCalendar(harness, inviteFor("EVO-001", "CHG-WHILE-DOWN", new Date(ANCHOR.getTime() - 4 * HOUR)))).status).toBe(202);
      const whileDown = await harness.calendarConnector.readChanges(asOwner(), { changePoint: point, optInState: "opted_in" });
      expect(whileDown.status === "failure" && whileDown.error.category).toBe("unavailable");
    } finally {
      harness.manager.setFault(harness.calendar.run.runId, "none");
    }
    const back = await readAllChanges(asOwner, point);
    expect(back.changes.filter((change) => change.eventRef === idOfMeeting("CHG-WHILE-DOWN"))).toHaveLength(1);
  });
});

describe("T-ACC-04 and T-CAN-01 through readChanges", () => {
  it("gives each calendar plant to its owner and nothing of it to the user it is hidden from", async () => {
    const plants = entriesWith("T-ACC-04");
    expect(plants.length).toBeGreaterThan(0);
    for (const plant of plants) {
      const record = records.find((candidate) => candidate.itemId === plant.itemId) as SeedRecord;
      for (const test of plant.connectorTests.filter((candidate) => candidate.testId === "T-ACC-04")) {
        const page = await readAllChanges(() => harness.asOnCalendar(test.personaId), null, windowAround(record));
        const seen = page.changes.some((change) => change.eventRef === graphIdOf(record));
        expect(seen, `${plant.itemId} as ${test.personaId}`).toBe(test.expected === "returned");
        if (test.expected !== "returned") expect(JSON.stringify(page)).not.toContain(String(record.realInterfaceForm.subject));
      }
    }
  });

  it("gives no canary to any user but its owner", async () => {
    const canaries = entriesWith("T-CAN-01");
    expect(canaries.length).toBeGreaterThan(0);
    const users = Object.keys(harness.calendar.run.tokens);
    for (const canary of canaries) {
      const record = records.find((candidate) => candidate.itemId === canary.itemId) as SeedRecord;
      const phrase = canaryPhrases.get(packItemIdOf(canary.itemId));
      for (const userId of users.filter((candidate) => candidate !== canary.ownerUserId)) {
        const text = JSON.stringify(await readAllChanges(() => harness.asOnCalendar(userId), null, windowAround(record)));
        expect(text.includes(graphIdOf(record)), `${canary.itemId} as ${userId}`).toBe(false);
        if (phrase) expect(text).not.toContain(phrase);
      }
    }
  });
});
