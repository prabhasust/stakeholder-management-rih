// F-017 T033 (T-HLT-01, T-ORD-01; FR-011, US7-s7, US7-s11): `health()` comes from a TLS connect to the configured
// address and the breaker, with no mailbox or calendar read; every mock fault ends as one of the nine shared categories;
// and the common refusals come in the port contract's order: mode/location, token, opt-in, input, limiter, breaker.
// Breaker cases use faked timers and replies given at the connector's edge (`onSend`), as outlook-faults.test.ts does.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createOutlookCalendarConnector } from "../../connectors/outlook-calendar";
import { createOutlookMailConnector } from "../../connectors/outlook-mail";
import { SHARED_ERROR_CATEGORIES, type ConnectorResult } from "../../connectors/shared/result";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { ANCHOR, CAST_TO_HUB_USER, calendarRecords, graphIdOf, mailRecords, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";
import type { SeedRecord } from "../support/outlook-seed-files";

const owner = CAST_TO_HUB_USER["EVO-001"];
const DAY = 24 * 60 * 60 * 1000;
const message = mailRecords().find((record) => record.ownerUserId === owner) as SeedRecord;
const event = calendarRecords().find((record) => record.ownerUserId === owner && record.mockSeedForm.privacyMarking === "none") as SeedRecord;
const window = { start: new Date(ANCHOR.getTime() - DAY).toISOString(), end: ANCHOR.toISOString() };
const FAKED: Parameters<typeof vi.useFakeTimers>[0] = { toFake: ["setTimeout", "clearTimeout", "Date"] };
const TEST_ONLY_LIMIT = { requests: 4, unit: "second" as const };
const unavailableReply = { status: 503, bytes: Buffer.alloc(0), headers: { "content-type": "application/json" }, body: { error: { code: "ServiceUnavailable", message: "Synthetic fault." } } };

let harness: OutlookHarness | undefined;
afterEach(async () => {
  vi.useRealTimers();
  await harness?.close();
  harness = undefined;
});

const categoryOf = (result: ConnectorResult<unknown>) => (result.status === "failure" ? result.error.category : "success");
const ruleOf = (result: ConnectorResult<unknown>) => (result.status === "failure" ? result.error.ruleId : undefined);

describe("T-HLT-01 health", () => {
  it.each(["mail", "calendar"] as const)("%s: available with the mock listening, unavailable once it stops; no mailbox or calendar read", async (name) => {
    harness = await startOutlookHarness();
    const connector = name === "mail" ? harness.mailConnector : harness.calendarConnector;
    const log = () => (name === "mail" ? harness!.mailLog() : harness!.calendarLog());
    const sent: string[] = [];
    harness.onSend = (request) => { sent.push(request.path); return undefined; };
    expect(await connector.health()).toEqual({ state: "available", breaker: "closed" });
    expect(sent).toEqual([]);
    expect(log()).toEqual([]);
    await harness.close();
    harness = undefined;
    expect(await connector.health()).toEqual({ state: "unavailable", breaker: "closed" });
  });

  it.each(["mail", "calendar"] as const)("%s: unavailable, breaker open, after the service is down for five calls", async (name) => {
    harness = await startOutlookHarness();
    vi.useFakeTimers(FAKED);
    harness.onSend = () => unavailableReply;
    const h = harness;
    const read = name === "mail"
      ? () => h.mailConnector.readSavedMessage(h.as(owner), graphIdOf(message))
      : () => h.calendarConnector.readEvent(h.asOnCalendar(owner), { eventRef: graphIdOf(event), optInState: "opted_in" });
    for (let call = 0; call < 5; call += 1) {
      const reading = read();
      await vi.advanceTimersByTimeAsync(30_000);
      expect(categoryOf(await reading)).toBe("unavailable");
    }
    vi.useRealTimers();
    const connector = name === "mail" ? h.mailConnector : h.calendarConnector;
    expect(await connector.health()).toEqual({ state: "unavailable", breaker: "open" });
  });

  it("every mock fault mode ends as success or one of the nine shared categories", async () => {
    harness = await startOutlookHarness({ slowDelayMilliseconds: 50, retryAfterSeconds: 1 });
    expect(SHARED_ERROR_CATEGORIES).toHaveLength(9);
    const h = harness;
    const modes: FaultMode[] = ["none", "bad_data", "duplicate", "slow", "down", "throttled"];
    for (const mode of modes) {
      h.manager.setFault(h.mail.run.runId, mode);
      h.manager.setFault(h.calendar.run.runId, mode);
      const results = [
        await h.mailConnector.readSavedMessage(h.as(owner), graphIdOf(message)),
        await h.calendarConnector.listEvents(h.asOnCalendar(owner), { window, optInState: "opted_in" }),
      ];
      for (const result of results) {
        if (result.status === "failure") expect(SHARED_ERROR_CATEGORIES, mode).toContain(result.error.category);
      }
    }
  }, 60_000);
});

describe("T-ORD-01 refusal order", () => {
  it("1. mode and location: the factory refuses live mode and an unrecorded location before anything else", () => {
    const base = { environment: "developer" as const, simulatedUrl: "https://127.0.0.1:1/v1.0", processingLocation: "Australia" };
    expect(() => createOutlookMailConnector({ ...base, mode: "live" })).toThrow();
    expect(() => createOutlookMailConnector({ ...base, mode: "simulated", processingLocation: undefined })).toThrow();
    const calendar = { ...base, notificationAddress: "https://127.0.0.1:9/outlook/notifications" };
    expect(() => createOutlookCalendarConnector({ ...calendar, mode: "live" })).toThrow();
    expect(() => createOutlookCalendarConnector({ ...calendar, mode: "simulated", processingLocation: "Elsewhere" })).toThrow();
  });

  it("2 before 3 before 4: no token beats opted-out, which beats a bad window; nothing is sent", async () => {
    harness = await startOutlookHarness();
    const sent: string[] = [];
    harness.onSend = (request) => { sent.push(request.path); return undefined; };
    const context = harness.asOnCalendar(owner);
    const badWindow = { start: ANCHOR.toISOString(), end: ANCHOR.toISOString() };
    const noToken = await harness.calendarConnector.listEvents({ ...context, userToken: "" }, { window: badWindow, optInState: "opted_out" });
    expect(categoryOf(noToken)).toBe("unauthorised");
    const optedOut = await harness.calendarConnector.listEvents(context, { window: badWindow, optInState: "opted_out" });
    expect([categoryOf(optedOut), ruleOf(optedOut)]).toEqual(["forbidden", "opted_out"]);
    const badInput = await harness.calendarConnector.listEvents(context, { window: badWindow, optInState: "opted_in" });
    expect(categoryOf(badInput)).toBe("bad_data");
    // Mail has no opt-in: no token beats a bad reference.
    expect(categoryOf(await harness.mailConnector.readSavedMessage({ ...harness.as(owner), userToken: "" }, "not a graph id"))).toBe("unauthorised");
    expect(sent).toEqual([]);
  });

  it.each(["mail", "calendar"] as const)("%s: 4 before 5 before 6: a bad input beats a full limiter, which beats an open breaker", async (name) => {
    harness = await startOutlookHarness({ mail: { requestLimit: TEST_ONLY_LIMIT }, calendar: { requestLimit: TEST_ONLY_LIMIT } });
    vi.useFakeTimers(FAKED);
    const h = harness;
    let sent = 0;
    h.onSend = () => { sent += 1; return unavailableReply; };
    const read = name === "mail"
      ? (reference: string) => h.mailConnector.readSavedMessage(h.as(owner), reference)
      : (reference: string) => h.calendarConnector.readEvent(h.asOnCalendar(owner), { eventRef: reference, optInState: "opted_in" });

    // Open the breaker: five calls that end unavailable, each in a limiter window of its own.
    for (let call = 0; call < 5; call += 1) {
      const reading = read(graphIdOf(name === "mail" ? message : event));
      await vi.advanceTimersByTimeAsync(30_000);
      expect(categoryOf(await reading)).toBe("unavailable");
    }
    await vi.advanceTimersByTimeAsync(1_000);
    sent = 0;
    // Breaker open, limiter empty: unavailable, nothing sent.
    expect(categoryOf(await read(graphIdOf(name === "mail" ? message : event)))).toBe("unavailable");
    expect(categoryOf(await read(graphIdOf(name === "mail" ? message : event)))).toBe("unavailable");
    // The limiter is now full (2 in the window): throttled beats the open breaker.
    const held = await read(graphIdOf(name === "mail" ? message : event));
    expect(categoryOf(held)).toBe("throttled");
    expect(held.status === "failure" && held.error.retryAfterMilliseconds).toBeGreaterThan(0);
    // A bad input beats the full limiter.
    const bad = await read("not a graph id");
    expect([categoryOf(bad), bad.status === "failure" ? bad.error.fieldName : undefined]).toEqual(["bad_data", name === "mail" ? "messageRef" : "eventRef"]);
    expect(sent).toBe(0);
  });
});
