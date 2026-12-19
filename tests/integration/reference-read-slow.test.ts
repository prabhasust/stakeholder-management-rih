// F-042 T023 (T-DB-04, T-FLT-04 quick check; FR-007, FR-021, NFR-PERF-02; P-05): a database that is slow past 1,000 ms is answered
// `not_available` / `database_unavailable` within 1,500 ms for 95% of requests, and each request still reaches the mock once.
// The 21st-request part of T-DB-04 is the per-user limiter, which comes with T030 (its test is in T029's fault tests).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { expectRanAtLeastOne } from "../helpers/answer-key-cases";
import { referenceBffContract, referenceCalls, startReferenceSystem, tokenOfRequester, type ReferenceAnswerOut, type ReferenceSystem } from "../helpers/reference-data-system";

vi.setConfig({ testTimeout: 120_000 });

let ref: ReferenceSystem;
beforeAll(async () => { ref = await startReferenceSystem(); }, 240_000);
afterAll(async () => {
  ref?.system.wider.database.setFault("none");
  await ref?.stop();
}, 60_000);

describe("T-FLT-04 a malformed answer from the database", () => {
  // First in the file: the slow test below opens the breaker, and a call it refuses never reaches the mock.
  it("answers not_available / database_bad_data, sends one flow.failed, and passes on nothing of the body", async () => {
    const token = await tokenOfRequester(ref.system, "net-G");
    const { page } = referenceCalls(ref.system);
    ref.system.wider.database.setFault("bad_data");
    const reply = await page(token, "projects");
    ref.system.wider.database.setFault("none");
    const answer = reply.json() as ReferenceAnswerOut;
    expect(reply.status).toBe(200);
    expect([answer.status, answer.reason?.code, answer.rows]).toEqual(["not_available", "database_bad_data", undefined]);
    expect(JSON.stringify(answer)).not.toMatch(/unfinished/);
    expect(referenceBffContract.validateDetailed("ReferenceAnswer", answer)).toEqual([]);
    expect(ref.captured.events.filter((event) => event.detail?.includes("flowId=reference-read"))).toHaveLength(1);
  });
});

describe("T-DB-04 a slow database", () => {
  it("answers 20 requests sent together as not_available / database_unavailable, 95% within 1,500 ms, and the mock sees all 20", async () => {
    const token = await tokenOfRequester(ref.system, "net-G");
    const { page } = referenceCalls(ref.system);
    // Two ordinary reads first, so the first-use costs of the process (compiling, key reads) are not counted as slowness.
    await page(token, "projects");
    await page(token, "sites");
    ref.captured.logs.length = 0;
    const before = (await ref.system.wider.database.requests()).length;
    ref.system.wider.database.setFault("slow");

    const timed = await Promise.all(Array.from({ length: 20 }, async () => {
      const started = Date.now();
      const reply = await page(token, "projects", undefined, randomUUID());
      return { reply, milliseconds: Date.now() - started };
    }));
    ref.system.wider.database.setFault("none");

    expectRanAtLeastOne(timed.length);
    for (const { reply } of timed) {
      expect(reply.status).toBe(200);
      const answer = reply.json() as ReferenceAnswerOut;
      expect(answer.status).toBe("not_available");
      expect(answer.reason?.code).toBe("database_unavailable");
      expect(answer.rows).toBeUndefined();
      expect(referenceBffContract.validateDetailed("ReferenceAnswer", answer)).toEqual([]);
    }
    // Timed by the hub from the start of each request to its answer (the gateway's own log line), not by this test's client: the
    // client and the system share one process here, so 20 TLS handshakes and 20 sign-ins would be counted as the database's slowness.
    const elapsed = ref.captured.logs.filter((entry) => entry.outcome === "timeout" || entry.outcome === "unavailable").map((entry) => entry.elapsedMilliseconds ?? Number.POSITIVE_INFINITY).sort((a, b) => a - b);
    expect(elapsed).toHaveLength(20);
    expect(elapsed[Math.ceil(elapsed.length * 0.95) - 1]).toBeLessThanOrEqual(1500);
    // Nothing is waited on for longer than the clock allows: no request is held more than a few seconds by the test's own client either.
    expect(Math.max(...timed.map((item) => item.milliseconds))).toBeLessThan(5000);
    // The slow mock logs a call when it answers, which is after its delay; wait for all 20.
    await vi.waitFor(async () => { expect((await ref.system.wider.database.requests()).length - before).toBe(20); }, { timeout: 30_000, interval: 500 });

    // The 21st: the 20 timed-out calls opened the breaker, so it is answered the same way and the mock gets nothing.
    const reply = await page(token, "projects", undefined, randomUUID());
    const answer = reply.json() as ReferenceAnswerOut;
    expect([reply.status, answer.status, answer.reason?.code]).toEqual([200, "not_available", "database_unavailable"]);
    expect((await ref.system.wider.database.requests()).length - before).toBe(20);
  });

  // The malformed-body mode is T029's (each of the five modes in each mock); the answer for it is decided there.
  it("answers not_available / database_unavailable when the database is down or throttled", async () => {
    const token = await tokenOfRequester(ref.system, "net-G");
    const { page } = referenceCalls(ref.system);
    const seen: Array<[string, string | undefined, string | undefined]> = [];
    for (const mode of ["down", "throttled"] as const) {
      ref.system.wider.database.setFault(mode);
      const answer = (await page(token, "projects")).json() as ReferenceAnswerOut;
      seen.push([mode, answer.status, answer.reason?.code]);
    }
    ref.system.wider.database.setFault("none");
    expect(seen).toEqual([["down", "not_available", "database_unavailable"], ["throttled", "not_available", "database_unavailable"]]);
  });
});
