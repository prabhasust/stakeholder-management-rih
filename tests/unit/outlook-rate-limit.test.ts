// F-017 T033 (T-RATE-01; NFR-002, US7-s10, NFR-PERF-10): with a test-only limit, the extra calls in a window are held
// back by the connector as `throttled`, with how long to wait, and never reach the mock. The limit of 4 a second is a
// test value (the connector uses half of it, 2); SYS-002 and SYS-021 have no recorded limit, so headroom is F-036's.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { OutlookCalendarConnector } from "../../connectors/outlook-calendar";
import type { OutlookMailConnector } from "../../connectors/outlook-mail";
import { ANCHOR, CAST_TO_HUB_USER, graphIdOf, mailRecords, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";

const owner = CAST_TO_HUB_USER["EVO-001"];
const other = CAST_TO_HUB_USER["EVO-002"];
const TEST_ONLY_LIMIT = { requests: 4, unit: "second" as const };
const DAY = 24 * 60 * 60 * 1000;
const letter = mailRecords().find((record) => record.ownerUserId === owner);

let harness: OutlookHarness;
beforeAll(async () => {
  harness = await startOutlookHarness({ mail: { requestLimit: TEST_ONLY_LIMIT }, calendar: { requestLimit: TEST_ONLY_LIMIT } });
});
afterAll(async () => harness.close());

describe("T-RATE-01 the per-user limiter", () => {
  it("mail: the third call in a second is throttled with a wait, and never reaches the mock", async () => {
    if (!letter) throw new Error("The seed has no letter for the owner.");
    const before = harness.mailLog().length;
    const results = [];
    for (let call = 0; call < 3; call += 1) results.push(await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(letter)));
    expect(results.slice(0, 2).map((result) => result.status)).toEqual(["success", "success"]);
    const held = results[2];
    expect(held.status === "failure" && held.error.category).toBe("throttled");
    expect(held.status === "failure" && held.error.retryAfterMilliseconds).toBeGreaterThan(0);
    expect(harness.mailLog().length - before).toBe(2);
    // Another user has a window of their own.
    expect((await harness.mailConnector.readSavedMessage(harness.as(other), graphIdOf(letter))).status).not.toBe("success");
    expect(harness.mailLog().length - before).toBe(3);
    // The state report holds the counts, keyed by user reference only.
    const counts = (harness.mailConnector as unknown as OutlookMailConnector).stateReport().limiterCounts;
    expect(counts[owner]).toBe(2);
  });

  it("calendar: the third call in a second is throttled and never reaches the mock", async () => {
    const window = { start: new Date(ANCHOR.getTime() - DAY).toISOString(), end: ANCHOR.toISOString() };
    const before = harness.calendarLog().length;
    const results = [];
    for (let call = 0; call < 3; call += 1) results.push(await harness.calendarConnector.listEvents(harness.asOnCalendar(owner), { window, optInState: "opted_in" }));
    expect(results.slice(0, 2).map((result) => result.status)).toEqual(["success", "success"]);
    expect(results[2].status === "failure" && results[2].error.category).toBe("throttled");
    expect(harness.calendarLog().length - before).toBe(2);
    expect((harness.calendarConnector as unknown as OutlookCalendarConnector).stateReport().limiterCounts[owner]).toBe(2);
    // A held-back call gets a diagnostic of its own, with the outcome throttled.
    expect(harness.diagnostics.filter((entry) => entry.target === "CON-03" && entry.outcome === "throttled").length).toBeGreaterThanOrEqual(1);
  });
});
