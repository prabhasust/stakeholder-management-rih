// F-017 T031 (T-FLT-01 to T-FLT-05, connector half; FR-012, FR-013, SC-005, SC-006): each connector returns an item
// once, or says plainly that it could not, in each fault mode. Throttled, slow and down are timed with faked timers and
// replies given at the connector's edge (`onSend`), so the waits are exact; bad data and duplicate use the mocks' own
// fault modes. The mocks' fault modes themselves are tested in T012 and T013.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ConnectorResult } from "../../connectors/shared/result";
import {
  ANCHOR, CAST_TO_HUB_USER, calendarRecords, graphIdOf, mailRecords, startOutlookHarness, type OutlookHarness, type SentRequest,
} from "../helpers/outlook-harness";
import type { SeedRecord } from "../support/outlook-seed-files";

const owner = CAST_TO_HUB_USER["EVO-001"];
const DAY = 24 * 60 * 60 * 1000;
const message = mailRecords().find((record) => record.ownerUserId === owner) as SeedRecord;
const event = calendarRecords().find((record) => record.ownerUserId === owner && record.mockSeedForm.privacyMarking === "none") as SeedRecord;
const window = { start: new Date(ANCHOR.getTime() - 30 * DAY).toISOString(), end: new Date(ANCHOR.getTime() + DAY).toISOString() };
// Only the timers the retry and time-out use; real network I/O still runs.
const FAKED: Parameters<typeof vi.useFakeTimers>[0] = { toFake: ["setTimeout", "clearTimeout", "Date"] };

const graphError = (status: number, code: string, retryAfterSeconds?: number) => ({
  status, bytes: Buffer.alloc(0),
  headers: { "content-type": "application/json", ...(retryAfterSeconds === undefined ? {} : { "retry-after": String(retryAfterSeconds) }) },
  body: { error: { code, message: "Synthetic fault." } },
});

let harness: OutlookHarness;
beforeEach(async () => { harness = await startOutlookHarness(); });
afterEach(async () => {
  vi.useRealTimers();
  await harness.close();
});

/** The two connectors, each with one read that reaches its mock. */
const reads: Array<[string, (h: OutlookHarness) => Promise<ConnectorResult<unknown>>]> = [
  ["mail", (h) => h.mailConnector.readSavedMessage(h.as(owner), graphIdOf(message))],
  ["calendar", (h) => h.calendarConnector.readEvent(h.asOnCalendar(owner), { eventRef: graphIdOf(event), optInState: "opted_in" })],
];

/** Lets real I/O run while timers are faked: waits, a turn of the event loop at a time, until the condition holds. */
async function until(condition: () => boolean): Promise<void> {
  for (let turn = 0; turn < 5_000 && !condition(); turn += 1) await new Promise((resolve) => setImmediate(resolve));
  expect(condition()).toBe(true);
}

describe.each(reads)("%s connector", (_name, read) => {
  it("T-FLT-01 throttled: waits at least Retry-After before retrying, and a later success returns the item once", async () => {
    vi.useFakeTimers(FAKED);
    const sent: SentRequest[] = [];
    harness.onSend = (request) => {
      sent.push(request);
      return sent.length === 1 ? graphError(429, "ApplicationThrottled", 2) : undefined;
    };
    let result: ConnectorResult<unknown> | undefined;
    void read(harness).then((value) => { result = value; });
    await vi.advanceTimersByTimeAsync(1_999);
    expect(sent).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1_001);
    await until(() => result !== undefined);
    expect(result?.status).toBe("success");
    expect(result?.retryCount).toBe(1);
    expect(sent).toHaveLength(2);
  });

  it("T-FLT-01 throttled: spent retries end as throttled, never a success", async () => {
    vi.useFakeTimers(FAKED);
    let sent = 0;
    harness.onSend = () => { sent += 1; return graphError(429, "ApplicationThrottled", 1); };
    const reading = read(harness);
    await vi.advanceTimersByTimeAsync(30_000);
    const result = await reading;
    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(sent).toBe(3);
  });

  it("T-FLT-02 slow: an attempt cut off at 8,000 ms against a 10,000 ms reply is a timeout", async () => {
    vi.useFakeTimers(FAKED);
    let sent = 0;
    harness.onSend = () => {
      sent += 1;
      return new Promise((resolve) => setTimeout(() => resolve({ status: 200, headers: {}, bytes: Buffer.alloc(0), body: undefined }), 10_000));
    };
    const reading = read(harness);
    await vi.advanceTimersByTimeAsync(31_000);
    const result = await reading;
    expect(result.status === "failure" && result.error.category).toBe("timeout");
    expect(sent).toBeGreaterThanOrEqual(1);
  });

  it("T-FLT-03 down: the breaker opens after 5 failed calls, then refuses unavailable without a request", async () => {
    vi.useFakeTimers(FAKED);
    let sent = 0;
    harness.onSend = () => { sent += 1; return graphError(503, "ServiceUnavailable"); };
    for (let call = 0; call < 5; call += 1) {
      const reading = read(harness);
      await vi.advanceTimersByTimeAsync(30_000);
      const result = await reading;
      expect(result.status === "failure" && result.error.category).toBe("unavailable");
    }
    const before = sent;
    const refused = await read(harness);
    expect(refused.status === "failure" && refused.error.category).toBe("unavailable");
    expect(sent).toBe(before);
  });
});

describe("T-FLT-04 bad data", () => {
  it("calendar: the malformed event is rejected and counted, the good ones are returned, and the connector continues", async () => {
    harness.manager.setFault(harness.calendar.run.runId, "bad_data");
    const page = await harness.calendarConnector.listEvents(harness.asOnCalendar(owner), { window, optInState: "opted_in", pageSize: 100 });
    expect(page.status).toBe("success");
    if (page.status === "success") {
      expect(page.value.rejectedCount).toBe(1);
      expect(page.value.events.length).toBeGreaterThan(0);
      expect(JSON.stringify(page.value)).not.toContain("FAULT-SYS-021-MALFORMED");
    }
    harness.manager.setFault(harness.calendar.run.runId, "none");
    expect((await harness.calendarConnector.readEvent(harness.asOnCalendar(owner), { eventRef: graphIdOf(event), optInState: "opted_in" })).status).toBe("success");
  });

  it("mail: bad_data, with no content passed on", async () => {
    harness.manager.setFault(harness.mail.run.runId, "bad_data");
    const result = await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(message));
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect("value" in result).toBe(false);
  });
});

describe("T-FLT-05 duplicate", () => {
  it("calendar: each event appears once", async () => {
    harness.manager.setFault(harness.calendar.run.runId, "duplicate");
    const page = await harness.calendarConnector.listEvents(harness.asOnCalendar(owner), { window, optInState: "opted_in", pageSize: 100 });
    expect(page.status).toBe("success");
    const refs = page.status === "success" ? page.value.events.map((listed) => listed.eventRef) : [];
    expect(refs.length).toBeGreaterThan(0);
    expect(new Set(refs).size).toBe(refs.length);
  });

  it("mail: a message read twice gives one stableIdentity", async () => {
    const plain = await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(message));
    harness.manager.setFault(harness.mail.run.runId, "duplicate");
    const again = await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(message));
    expect(plain.status === "success" && again.status === "success").toBe(true);
    if (plain.status === "success" && again.status === "success") expect(again.value.stableIdentity).toBe(plain.value.stableIdentity);
  });
});
