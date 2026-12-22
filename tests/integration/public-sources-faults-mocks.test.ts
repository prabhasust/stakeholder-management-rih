// T021: each mock's own five fault modes on the wire, as the mock specifications' tables say (FR-022, SIM-MCK-05).
// The shared fault helper is not used by these mocks, so each mode is checked here: 503; the normal reply after a delay
// (10,000 ms, shortened here with `slowDelayMilliseconds`); 429 with `Retry-After: 2`; a bad element at index 1, or
// last; the named item twice. No test control is ever faulted.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS } from "../../mocks/shared/public-source-faults";
import {
  FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, SEEDED_LODGER_ID, TEST_PERSONA_ID,
  daysFromT, startPublicSources, type PublicSourcesHarness, type SourceRun,
} from "../helpers/public-sources-harness";
import { feedsSeed, portalSeed } from "../helpers/public-sources-data";

const ORG = "City and Environment Directorate";
const SLOW_FOR_TESTS = 80;
const MARKED_TEXT = "We ask for a longer reply period. SIMULATED DATA – NOT A REAL COMMUNICATION";
const FAULT_MODES = ["down", "slow", "throttled", "bad_data", "duplicate"] as const;

const people = (sinceDays: number): string =>
  `/directory/people?org=${encodeURIComponent(ORG)}&changedSince=${encodeURIComponent(daysFromT(sinceDays).toISOString())}`;
const policy = (sinceDays: number): string => `/policy/items?since=${encodeURIComponent(daysFromT(sinceDays).toISOString())}`;
const consultations = "/policy/consultations?status=open";
const itemsOf = (body: unknown): unknown[] => (body as { items: unknown[] }).items;
const idsOf = (body: unknown): string[] => (itemsOf(body) as Array<{ itemId: string }>).map((item) => item.itemId);
const payloadOf = (seedRecords: Array<{ itemId: string; mockSeedForm: Record<string, unknown> }>, fixture: string): string =>
  seedRecords.find((record) => record.itemId === fixture)!.mockSeedForm.payload as string;

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources({ slowDelayMilliseconds: SLOW_FOR_TESTS }); });
afterAll(async () => { await harness.close(); });

describe("the fault defaults the mock specifications give", () => {
  it("slow is 10,000 ms and throttled is Retry-After 2", () => {
    expect(DEFAULT_SLOW_DELAY_MILLISECONDS).toBe(10_000);
    expect(DEFAULT_RETRY_AFTER_SECONDS).toBe(2);
  });
});

describe("feeds mock faults (SYS-013)", () => {
  const reads = [people(-30), policy(-250), consultations];
  const readerOf = (run: SourceRun) => run.token(FEEDS_SERVICE_PERSONA_ID);

  it("down answers 503 on each read", async () => {
    const run = harness.newRun("feeds");
    harness.setFault(run, "down");
    for (const path of reads) {
      const reply = await harness.call(run, "GET", path, readerOf(run));
      expect(reply.status).toBe(503);
      expect(reply.body).toMatchObject({ type: "unavailable", status: 503 });
    }
  });

  it("slow answers the normal reply after the delay", async () => {
    const run = harness.newRun("feeds");
    harness.setFault(run, "slow");
    const startedAt = Date.now();
    const reply = await harness.call(run, "GET", people(-30), readerOf(run));
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(SLOW_FOR_TESTS - 10);
    expect(idsOf(reply.body)).toEqual(["PACK-ITEM-710044", "PACK-ITEM-710045", "PACK-ITEM-710043"]);
  });

  it("throttled answers 429 with Retry-After 2 on each read", async () => {
    const run = harness.newRun("feeds");
    harness.setFault(run, "throttled");
    for (const path of reads) {
      const reply = await harness.call(run, "GET", path, readerOf(run));
      expect(reply.status).toBe(429);
      expect(reply.headers.get("retry-after")).toBe("2");
    }
  });

  it("throttled uses the Retry-After a test sets", async () => {
    const other = await startPublicSources({ retryAfterSeconds: 7 });
    try {
      const run = other.newRun("feeds");
      other.setFault(run, "throttled");
      const reply = await other.call(run, "GET", people(-30), run.token(FEEDS_SERVICE_PERSONA_ID));
      expect(reply.headers.get("retry-after")).toBe("7");
    } finally {
      await other.close();
    }
  });

  it("bad_data puts the unfinished payload at index 1, or last when there is at most one item", async () => {
    const run = harness.newRun("feeds");
    harness.setFault(run, "bad_data");
    const payload = payloadOf(feedsSeed().records, "FAULT-SYS-013-MALFORMED");

    const several = await harness.call(run, "GET", people(-15), readerOf(run), { expectContractFailure: true });
    expect(several.status).toBe(200);
    expect(itemsOf(several.body)[1]).toBe(payload);
    expect(itemsOf(several.body)).toHaveLength(3);

    // F-045 (T035) adds the consultation 730004, open at T, so the open read now holds two items: the payload is at index 1 and
    // the reply holds three.
    const two = await harness.call(run, "GET", consultations, readerOf(run), { expectContractFailure: true });
    expect(itemsOf(two.body)[1]).toBe(payload);
    expect(itemsOf(two.body)).toHaveLength(3);
    expect(two.contractErrors.length).toBeGreaterThan(0);

    // The case of at most one item is kept on a read that still holds one: the policy read from -7 days returns only F-045's 720004 (-6).
    const one = await harness.call(run, "GET", policy(-7), readerOf(run), { expectContractFailure: true });
    expect(itemsOf(one.body)[1]).toBe(payload);
    expect(itemsOf(one.body)).toHaveLength(2);
    expect(one.contractErrors.length).toBeGreaterThan(0);
  });

  it("duplicate sends the named item twice when the reply holds it, and leaves any other reply alone", async () => {
    const run = harness.newRun("feeds");
    harness.setFault(run, "duplicate");
    const reader = readerOf(run);

    const first = idsOf((await harness.call(run, "GET", people(-401), reader)).body).filter((id) => id === "PACK-ITEM-710001");
    expect(first).toEqual(["PACK-ITEM-710001", "PACK-ITEM-710001"]);
    expect(idsOf((await harness.call(run, "GET", people(-30), reader)).body)).toEqual(["PACK-ITEM-710044", "PACK-ITEM-710045", "PACK-ITEM-710043"]);

    expect(idsOf((await harness.call(run, "GET", policy(-250), reader)).body).filter((id) => id === "PACK-ITEM-730001")).toHaveLength(2);
    // F-045 (T035): 730004 is open at T and follows 730001 in the open read; the read from -100 days also holds 730004 (-30), 720003 (-10) and 720004 (-6).
    expect(idsOf((await harness.call(run, "GET", consultations, reader)).body)).toEqual(["PACK-ITEM-730001", "PACK-ITEM-730001", "PACK-ITEM-730004"]);
    expect(idsOf((await harness.call(run, "GET", policy(-100), reader)).body))
      .toEqual(["PACK-ITEM-720001", "PACK-ITEM-730004", "PACK-ITEM-720002", "PACK-ITEM-720003", "PACK-ITEM-720004"]);
  });

  it.each(FAULT_MODES)("never faults a test control in %s mode", async (mode) => {
    const run = harness.newRun("feeds");
    harness.setFault(run, mode);
    const tester = run.token(TEST_PERSONA_ID);
    expect((await harness.call(run, "PUT", "/directory/feed-mode", tester, { body: { mode: "normal" } })).status).toBe(204);
    expect((await harness.call(run, "GET", "/status", tester)).status).toBe(200);
  });
});

describe("portal mock faults (SYS-023)", () => {
  const seededReceipt = "/gov/submissions/RCPT-740001XX";
  const lodge = (run: SourceRun) => harness.call(run, "POST", "/gov/submissions", run.token(SEEDED_LODGER_ID), {
    body: { consultationItemId: "PACK-ITEM-730001", text: MARKED_TEXT }, headers: { "Idempotency-Key": randomUUID() },
  });
  const read = (run: SourceRun) => harness.call(run, "GET", seededReceipt, run.token(PORTAL_SERVICE_PERSONA_ID));
  const submissionCount = async (run: SourceRun) =>
    ((await harness.call(run, "GET", "/status", run.token(TEST_PERSONA_ID))).body as { counts: { submissions: number } }).counts.submissions;

  it("down answers 503 to a lodging and a read, and records no lodging", async () => {
    const run = harness.newRun("portal");
    harness.setFault(run, "down");
    expect((await lodge(run)).status).toBe(503);
    expect((await read(run)).status).toBe(503);
    // The three seeded submissions (F-045's 740004 is the third) and no lodging.
    expect(await submissionCount(run)).toBe(3);
  });

  it("slow answers the normal reply after the delay", async () => {
    const run = harness.newRun("portal");
    harness.setFault(run, "slow");
    const startedAt = Date.now();
    const reply = await read(run);
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(SLOW_FOR_TESTS - 10);
    expect(reply.status).toBe(200);
  });

  it("throttled answers 429 with Retry-After 2 to a lodging and a read", async () => {
    const run = harness.newRun("portal");
    harness.setFault(run, "throttled");
    for (const reply of [await lodge(run), await read(run)]) {
      expect(reply.status).toBe(429);
      expect(reply.headers.get("retry-after")).toBe("2");
    }
  });

  it("bad_data answers a success status with the unfinished payload as a JSON string, and a lodging is still recorded once", async () => {
    const run = harness.newRun("portal");
    harness.setFault(run, "bad_data");
    const payload = payloadOf(portalSeed().records, "FAULT-SYS-023-MALFORMED");

    const lodged = await harness.call(run, "POST", "/gov/submissions", run.token(SEEDED_LODGER_ID), {
      body: { consultationItemId: "PACK-ITEM-730001", text: MARKED_TEXT }, headers: { "Idempotency-Key": randomUUID() }, expectContractFailure: true,
    });
    expect(lodged.status).toBe(201);
    expect(lodged.body).toBe(payload);
    const received = await harness.call(run, "GET", seededReceipt, run.token(PORTAL_SERVICE_PERSONA_ID), { expectContractFailure: true });
    expect(received.status).toBe(200);
    expect(received.body).toBe(payload);
    expect(received.contractErrors.length).toBeGreaterThan(0);
    // Three seeded (F-045's 740004 is the third) plus the one lodging.
    expect(await submissionCount(run)).toBe(4);
  });

  it("duplicate keeps one receipt for a lodging and answers a read once", async () => {
    const run = harness.newRun("portal");
    harness.setFault(run, "duplicate");
    const lodged = await lodge(run);
    expect(lodged.status).toBe(201);
    // Three seeded (F-045's 740004 is the third) plus the one lodging.
    expect(await submissionCount(run)).toBe(4);
    expect((await read(run)).body).toMatchObject({ receiptId: "RCPT-740001XX" });
  });

  it.each(FAULT_MODES)("never faults a test control in %s mode", async (mode) => {
    const run = harness.newRun("portal");
    harness.setFault(run, mode);
    const tester = run.token(TEST_PERSONA_ID);
    expect((await harness.call(run, "PUT", `${seededReceipt}/status`, tester, { body: { status: "closed" } })).status).toBe(204);
    expect((await harness.call(run, "GET", "/status", tester)).status).toBe(200);
  });
});
