// F-017 T025 (T-ID-03, T-ACC-03, T-EVT-01, T-PRV-01 list and read parts, T-CTR-02 connector part): the calendar
// connector reads the signed-in, opted-in user's own events only, never a private, confidential or personal one, and
// the calendar gateway reaches the mock with that user's own run token. Requirements: FS-CAP-02 (own calendar only),
// FS-CAP-03 (the read F-017 provides; the 30-minute measure is F-018's), FS-CAP-05 (private and confidential events
// are never returned).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CallContext, EventPage, EventWindow } from "../../connectors/outlook-calendar/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { createCalendarGateway } from "../../services/bff/src/outlook/calendar-gateway";
import { ANCHOR, CAST_TO_HUB_USER, calendarRecords, graphIdOf, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";
import type { SeedRecord } from "../support/outlook-seed-files";

const records = calendarRecords();
const userA = CAST_TO_HUB_USER["EVO-001"];
const userB = CAST_TO_HUB_USER["EVO-002"];
const recordOf = (prefix: string) => records.find((record) => record.itemId.startsWith(prefix)) as SeedRecord;
const ended = recordOf("CAL-ENDED-001-");
const marked = ["CAL-PRIVATE-001-", "CAL-CONFIDENTIAL-001-", "CAL-PERSONAL-001-"].map(recordOf);
const ofB = records.find((record) => record.ownerUserId === userB) as SeedRecord;
const HOUR = 60 * 60 * 1000;
const iso = (milliseconds: number) => new Date(milliseconds).toISOString();
const instant = (value: unknown) => Date.parse(`${(value as { dateTime: string }).dateTime.slice(0, 19)}Z`);

let harness: OutlookHarness;
beforeAll(async () => { harness = await startOutlookHarness(); });
afterAll(async () => { await harness.close(); });

function valueOf<T>(result: ConnectorResult<T>): T {
  if (result.status !== "success") throw new Error(`Expected success, got ${result.error.category} ${result.error.ruleId ?? ""}`);
  return result.value;
}

/** Every page of a window, as user A's or B's calendar connector sees it. */
async function wholeWindow(context: () => CallContext, window: EventWindow): Promise<EventPage> {
  const all: EventPage = { events: [], skippedCount: 0, rejectedCount: 0, nextCursor: null };
  let cursor: string | undefined;
  do {
    const page = valueOf(await harness.calendarConnector.listEvents(context(), { window, optInState: "opted_in", pageSize: 100, cursor }));
    all.events.push(...page.events);
    all.skippedCount += page.skippedCount;
    all.rejectedCount += page.rejectedCount;
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return all;
}

describe("T-ID-03 signed-in user only, on every calendar-reaching operation", () => {
  const window = { start: iso(ANCHOR.getTime() - HOUR), end: iso(ANCHOR.getTime()) };
  const calls: Array<[string, (context: CallContext) => Promise<ConnectorResult<unknown>>]> = [
    ["listEvents", (context) => harness.calendarConnector.listEvents(context, { window, optInState: "opted_in" })],
    ["readEvent", (context) => harness.calendarConnector.readEvent(context, { eventRef: graphIdOf(ended), optInState: "opted_in" })],
    ["readChanges", (context) => harness.calendarConnector.readChanges(context, { window, changePoint: null, optInState: "opted_in" })],
    ["setUpSubscription", (context) => harness.calendarConnector.setUpSubscription(context, { optInState: "opted_in" })],
    ["renewSubscription", (context) => harness.calendarConnector.renewSubscription(context, { subscriptionRef: "00000000-0000-4000-8000-000000000000", optInState: "opted_in" })],
    ["removeSubscription", (context) => harness.calendarConnector.removeSubscription(context, { subscriptionRef: "00000000-0000-4000-8000-000000000000" })],
  ];
  it.each(calls)("%s with no token (a background job, user not signed in) or a service identity is unauthorised, and the mock receives nothing", async (_name, call) => {
    const before = harness.calendarLog().length;
    const noToken = await call({ ...harness.asOnCalendar(userA), userToken: "" });
    const service = await call({ ...harness.asOnCalendar(userA), identity: { kind: "service", reference: "MOCK-BACKGROUND-SERVICE-PERSONA" } });
    for (const result of [noToken, service]) expect(result.status === "failure" && result.error.category).toBe("unauthorised");
    expect(harness.calendarLog().length).toBe(before);
  });
});

describe("T-ACC-03 own calendar only", () => {
  it("lists only user A's events, and B's event is not_found to A", async () => {
    const ownIds = new Set(records.filter((record) => record.ownerUserId === userA).map(graphIdOf));
    const window = { start: iso(ANCHOR.getTime() - 30 * 24 * HOUR), end: iso(ANCHOR.getTime() + 24 * HOUR) };
    const page = await wholeWindow(() => harness.asOnCalendar(userA), window);
    expect(page.events.length).toBeGreaterThan(0);
    for (const event of page.events) expect(ownIds.has(event.eventRef), event.eventRef).toBe(true);
    const notOwn = await harness.calendarConnector.readEvent(harness.asOnCalendar(userA), { eventRef: graphIdOf(ofB), optInState: "opted_in" });
    expect(notOwn.status === "failure" && notOwn.error.category).toBe("not_found");
  });
});

describe("T-EVT-01 an ended meeting with government attendees", () => {
  it("is listed over the last hour, with exactly the FR-007 fields; attendees carry name, work email and response only", async () => {
    expect(instant(ended.realInterfaceForm.end)).toBe(ANCHOR.getTime() - 30 * 60 * 1000);
    const page = await wholeWindow(() => harness.asOnCalendar(ended.ownerUserId), { start: iso(ANCHOR.getTime() - HOUR), end: iso(ANCHOR.getTime()) });
    const event = page.events.find((candidate) => candidate.eventRef === graphIdOf(ended));
    expect(event).toBeDefined();
    expect(Object.keys(event ?? {}).sort()).toEqual(["attendees", "body", "end", "eventRef", "isCancelled", "isOnlineMeeting", "location", "organiser", "seriesRef", "sharedIdentity", "start", "subject"]);
    expect(event?.attendees.length).toBeGreaterThan(0);
    for (const attendee of event?.attendees ?? []) {
      expect(Object.keys(attendee).sort()).toEqual(["name", "response", "workEmail"]);
      expect(attendee.workEmail).toMatch(/@gov-sim\.example$/);
    }
  });
});

describe("T-PRV-01 privacy-marked events (list and read parts)", () => {
  it("gives nothing through listEvents (skippedCount 3) or readEvent (not_found)", async () => {
    const owner = marked[0].ownerUserId;
    expect(marked.every((record) => record.ownerUserId === owner)).toBe(true);
    const starts = marked.map((record) => instant(record.realInterfaceForm.start));
    const ends = marked.map((record) => instant(record.realInterfaceForm.end));
    const window = { start: iso(Math.min(...starts) - HOUR), end: iso(Math.max(...ends) + HOUR) };
    const page = await wholeWindow(() => harness.asOnCalendar(owner), window);
    expect(page.skippedCount).toBe(3);
    const markedIds = new Set(marked.map(graphIdOf));
    expect(page.events.some((event) => markedIds.has(event.eventRef))).toBe(false);
    for (const record of marked) {
      const read = await harness.calendarConnector.readEvent(harness.asOnCalendar(owner), { eventRef: graphIdOf(record), optInState: "opted_in" });
      expect(read.status === "failure" && read.error.category, record.itemId).toBe("not_found");
    }
  });
});

describe("opt-in (common refusal 3)", () => {
  it("refuses a missing or opted_out state with forbidden opted_out, and sends nothing", async () => {
    const before = harness.calendarLog().length;
    for (const optInState of [undefined, "opted_out" as const]) {
      const read = await harness.calendarConnector.readEvent(harness.asOnCalendar(userA), { eventRef: graphIdOf(ended), optInState });
      expect(read.status === "failure" && read.error).toMatchObject({ category: "forbidden", ruleId: "opted_out" });
    }
    expect(harness.calendarLog().length).toBe(before);
  });
});

describe("calendar gateway (T027)", () => {
  it("reaches the mock with the signed-in user's own run token, mapped from the F-004 reference", async () => {
    const gateway = createCalendarGateway(harness.calendarConnector, (claims) => harness.calendar.run.tokens[claims.oid]);
    const before = harness.calendarLog().length;
    const read = await gateway.forUser({ reference: ended.ownerUserId, token: "test-only-validated-f004-token" }, "gateway-read-1")
      .readEvent({ eventRef: graphIdOf(ended), optInState: "opted_in" });
    expect(read.status).toBe("success");
    expect(harness.calendarLog().slice(before).map((entry) => entry.userId)).toEqual([ended.ownerUserId]);
    const unknown = await gateway.forUser({ reference: "not-a-seeded-user", token: "test-only-validated-f004-token" }, "gateway-read-2")
      .readEvent({ eventRef: graphIdOf(ended), optInState: "opted_in" });
    expect(unknown.status === "failure" && unknown.error.category).toBe("unauthorised");
    expect(harness.calendarLog().length).toBe(before + 1);
  });
});

// CR-F017-BRIEF: the body-free read, used only by F-030 briefing on a meeting. Every other caller keeps the read above unchanged.
describe("CR-F017-BRIEF the body-free read", () => {
  it("asks for no body, returns an empty body, and the default read still returns the body", async () => {
    const context = harness.asOnCalendar(ended.ownerUserId);
    const window = { start: iso(ANCHOR.getTime() - HOUR), end: iso(ANCHOR.getTime()) };
    const before = harness.calendar.mock.selectsAsked(harness.calendar.run.runId).length;
    const plainRead = valueOf(await harness.calendarConnector.readEvent(context, { eventRef: graphIdOf(ended), optInState: "opted_in" }));
    const freeRead = valueOf(await harness.calendarConnector.readEvent(context, { eventRef: graphIdOf(ended), optInState: "opted_in", withoutBody: true }));
    const freeList = valueOf(await harness.calendarConnector.listEvents(context, { window, optInState: "opted_in", withoutBody: true }));
    const asked = harness.calendar.mock.selectsAsked(harness.calendar.run.runId).slice(before);
    expect(asked.map((select) => select.split(",").includes("body"))).toEqual([true, false, false]);
    expect(plainRead.body.content.length).toBeGreaterThan(0);
    expect(freeRead.body).toEqual({ format: "text", content: "" });
    expect(freeRead.subject).toBe(plainRead.subject);
    expect(freeList.events.length).toBeGreaterThan(0);
    for (const event of freeList.events) expect(event.body.content).toBe("");
  });
});
