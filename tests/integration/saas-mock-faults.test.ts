// F-041 T009: T-MCK-04, the five fault modes of the SaaS mock (FR-019, SIM-MCK-05, rule SM-08).
import { afterEach, describe, expect, it } from "vitest";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { startSaasMock, type SaasMockHarness } from "../helpers/saas-mock-harness";
import { seedRecords } from "../helpers/saas-seed-file";

let harness: SaasMockHarness | undefined;

afterEach(async () => {
  await harness?.close();
  harness = undefined;
});

const idsOf = (text: string): string[] => (JSON.parse(text) as { records: Array<{ id: string }> }).records.map((record) => record.id);

async function withFault(mode: FaultMode, options = {}): Promise<SaasMockHarness> {
  harness = await startSaasMock(options);
  harness.manager.setFault(harness.runId, mode);
  return harness;
}

describe("T-MCK-04 the five fault modes, each until switched off", () => {
  it("down: 503 on both operations", async () => {
    const mock = await withFault("down");

    expect((await mock.readPage()).status).toBe(503);
    expect((await mock.offer({ subject: "Invented" })).status).toBe(503);
    expect(mock.mock.offeredRecords(mock.runId)).toEqual([]);

    mock.manager.setFault(mock.runId, "none");
    expect((await mock.readPage()).status).toBe(200);
  });

  it("throttled: 429 with Retry-After 1", async () => {
    const mock = await withFault("throttled");

    const reply = await mock.readPage();

    expect([reply.status, reply.headers["retry-after"]]).toEqual([429, "1"]);
  });

  it("slow: answers only after 10 seconds unless a test shortens it, having already done the work", async () => {
    const mock = await withFault("slow", { slowDelayMilliseconds: 300 });
    expect(mock.mock.describe().slowDelayMilliseconds).toBe(300);
    const started = Date.now();

    const pending = mock.offer({ subject: "Invented" });
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(mock.mock.offeredRecords(mock.runId)).toHaveLength(1);

    expect((await pending).status).toBe(201);
    expect(Date.now() - started).toBeGreaterThanOrEqual(290);
    expect((await startSaasMock().then(async (other) => { await other.close(); return other; })).mock.describe().slowDelayMilliseconds).toBe(10_000);
  });

  it("bad_data: the seed's malformed fixture in place of a reply", async () => {
    const mock = await withFault("bad_data");

    const reply = await mock.readPage();

    expect(reply.status).toBe(200);
    expect(() => JSON.parse(reply.text)).toThrow();
  });

  it("duplicate: a change read gives the duplicate fixture's record twice", async () => {
    const mock = await withFault("duplicate");

    const ids = idsOf((await mock.readPage()).text);

    expect(ids).toHaveLength(seedRecords().length + 1);
    expect(new Set(ids).size).toBe(seedRecords().length);
  });
});
