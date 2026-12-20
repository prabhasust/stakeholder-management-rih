// A save that the mail service throttles never half happens (TS-06; FR-003, FR-030, NFR-INT-03): either an item and
// 201, or 503 `source_throttled` with a time to wait and no item.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf, storedItemsOf } from "../support/capture-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-06 a throttled save", () => {
  it("nfr_int_03 answers 503 source_throttled with Retry-After and makes no item, and works afterwards", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    const before = storedItemsOf(system, userId).length;
    system.setMockFault(system.outlook.mail.runId, "throttled");
    const throttled = await user.save(reference);
    system.setMockFault(system.outlook.mail.runId, "none");
    expect(throttled.status, throttled.text).toBe(503);
    expect(throttled.body).toMatchObject({
      type: "urn:srih:problem:throttled", field: "source_throttled", detail: "Your email was not saved yet. Try again in a minute.",
    });
    expect(Number(throttled.headers["retry-after"])).toBeGreaterThanOrEqual(1);
    expect(storedItemsOf(system, userId)).toHaveLength(before);
    expect((await user.save(reference)).status).toBe(201);
  }, 60_000);

  it("fr_030 a mail service that is down answers 503 source_unavailable and makes no item", async () => {
    const { userId, reference } = firstOf("CAP-C05");
    const user = await captureUserOn(system, userId);
    system.setMockFault(system.outlook.mail.runId, "down");
    const refused = await user.save(reference);
    system.setMockFault(system.outlook.mail.runId, "none");
    expect(refused.status, refused.text).toBe(503);
    expect(refused.body).toMatchObject({ type: "urn:srih:problem:unavailable", field: "source_unavailable" });
    expect(storedItemsOf(system, userId).filter((row) => row.srih_sourcereference === reference)).toEqual([]);
  }, 60_000);
});
