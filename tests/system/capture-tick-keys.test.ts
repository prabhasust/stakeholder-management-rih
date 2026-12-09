// The Idempotency-Key of the two session tick doors (F-018; F-013 rule RDC-04; constitution P7): a matching run and a
// retry of waiting attachments take a key like every write door. A repeat with the same key gets the first reply and
// starts no second run; a run that failed is not kept; a kept reply never skips the access check.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { confirmLetterBelowHttp, letterName, MINUTE } from "../support/capture-attachments";
import { calendarRequests, captureUserOn, firstOf, withoutCreateRight } from "../support/capture-calls";
import { ENGAGER01 } from "../support/capture-matching";

const RUNS = "/calendar-matching/runs";
const RETRIES = "/waiting-attachments/retries";
// A mock that is down is tried again by the connector, with waits, before the call gives up.
vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => {
  system.records.reset();
  await system.runInternalPeopleSync();
});

/** Sends one tick door's request as the user, with the key given. */
async function tickAs(userId: string) {
  const user = await captureUserOn(system, userId);
  return (path: string, key: string) => user.post(path, undefined, { "idempotency-key": key });
}

describe("rdc_04 the session tick doors take an Idempotency-Key", () => {
  it.each([RUNS, RETRIES])("rdc_04 %s with no key, or one that is no uuid, is 400 and runs nothing", async (path) => {
    const user = await captureUserOn(system, ENGAGER01);
    const readsBefore = calendarRequests(system).length;

    const badHeaders: Record<string, string>[] = [{}, { "idempotency-key": "not-a-uuid" }];
    for (const headers of badHeaders) {
      const reply = await user.post(path, undefined, headers);
      expect(reply.status, reply.text).toBe(400);
      expect(reply.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "Idempotency-Key" });
    }
    expect(calendarRequests(system)).toHaveLength(readsBefore);
  });

  it("rdc_04 a repeated matching run gets the first reply and reads no calendar again", async () => {
    const tick = await tickAs(ENGAGER01);
    const key = randomUUID();

    const first = await tick(RUNS, key);
    expect(first.body.offered, first.text).toBeGreaterThan(0);
    const readsAfterFirst = calendarRequests(system).length;
    const repeat = await tick(RUNS, key);

    expect(repeat.body).toEqual(first.body);
    expect(calendarRequests(system)).toHaveLength(readsAfterFirst);
  });

  it("rdc_04 a repeated retry gets the first reply, not that of a second run", async () => {
    system.setMockFault(system.documents.runId, "down");
    // Confirmed long enough ago that the file is due now.
    await confirmLetterBelowHttp(system, new Date(Date.now() - 11 * MINUTE));
    system.setMockFault(system.documents.runId, "none");
    const tick = await tickAs(firstOf("CAP-C01").userId);
    const key = randomUUID();

    const first = await tick(RETRIES, key);
    expect(first.body, `${letterName()}: ${first.text}`).toEqual({ state: "ran", stored: 1, stillWaiting: 0, failed: 0 });
    const repeat = await tick(RETRIES, key);

    // A second run would have found nothing left to store.
    expect(repeat.body).toEqual(first.body);
  });

  it("rdc_04 a run that could not read the calendar is not kept: the same key runs again", async () => {
    const tick = await tickAs(ENGAGER01);
    const key = randomUUID();
    system.setMockFault(system.outlook.calendar.runId, "down");
    const failed = await tick(RUNS, key);
    system.setMockFault(system.outlook.calendar.runId, "none");

    expect(failed.status, failed.text).toBe(503);
    const again = await tick(RUNS, key);
    expect(again.status, again.text).toBe(200);
    expect(again.body.offered).toBeGreaterThan(0);
  });

  it.each([RUNS, RETRIES])("p7 %s repeated after the user loses the capture right is 403", async (path) => {
    const tick = await tickAs(ENGAGER01);
    const key = randomUUID();
    expect((await tick(path, key)).status).toBe(200);

    await withoutCreateRight(ENGAGER01, async () => {
      const repeat = await tick(path, key);
      expect(repeat.status, repeat.text).toBe(403);
    });
  });
});
