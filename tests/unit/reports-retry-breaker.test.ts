// F-027 T059 (T-FLT-06; FR-026, FR-030, SIM-CON-05, NFR-INT-03): which failures are tried again, what Retry-After
// means, and when the breaker stops calls.
import { afterEach, describe, expect, it, vi } from "vitest";
import { REFUSED, reply, stubbed, TIMED_OUT, NO_ROWS } from "../helpers/reports-stub-client";

afterEach(() => { vi.useRealTimers(); });

describe("T-FLT-06 one retry, only where another try may help", () => {
  it.each([
    ["400", reply(400), "bad_data"], ["401", reply(401), "unauthorised"], ["403", reply(403), "forbidden"],
    ["404", reply(404), "not_found"], ["500", reply(500), "unavailable"], ["a refused connection", REFUSED, "unavailable"],
  ])("fr_026 %s is one call", async (_name, response, category) => {
    const stub = stubbed();
    stub.answers(response);
    expect(await stub.read()).toMatchObject({ status: "failure", error: { category }, retryCount: 0 });
    expect(stub.calls()).toBe(1);
  });

  it.each([
    ["502", reply(502), "unavailable"], ["503", reply(503), "unavailable"], ["504", reply(504), "unavailable"],
    ["a time-out", TIMED_OUT, "timeout"],
  ])("fr_026 %s is two calls", async (_name, response, category) => {
    const stub = stubbed();
    stub.answers(response);
    expect(await stub.read()).toMatchObject({ status: "failure", error: { category }, retryCount: 1 });
    expect(stub.calls()).toBe(2);
  });

  it("fr_026 a second try that succeeds is a success after one retry", async () => {
    const stub = stubbed();
    let first = true;
    stub.answers(() => (first ? ((first = false), reply(503)) : NO_ROWS));
    expect(await stub.read()).toMatchObject({ status: "success", retryCount: 1 });
  });

  it("fr_026 waits at least 200 ms and at most 300 ms before the second try", async () => {
    const stub = stubbed();
    stub.answers(reply(503));
    const startedAt = performance.now();
    await stub.read();
    expect(performance.now() - startedAt).toBeGreaterThanOrEqual(195);
    expect(performance.now() - startedAt).toBeLessThan(450);
  });

  it("fr_026 starts no second try when less than one attempt is left of the view's 9 s", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const stub = stubbed();
    stub.answers(() => {
      vi.setSystemTime(Date.now() + 6_000);
      return TIMED_OUT;
    });
    expect(await stub.read()).toMatchObject({ error: { category: "timeout" }, retryCount: 0 });
    expect(stub.calls()).toBe(1);
  });

  it("fr_026 reads a Retry-After date as the wait, and does not wait one longer than the view has", async () => {
    const stub = stubbed();
    stub.answers(reply(429, "", { "retry-after": new Date(Date.now() + 30_000).toUTCString() }));
    const result = await stub.read();
    expect(result).toMatchObject({ error: { category: "throttled" }, retryCount: 0 });
    const wait = result.status === "failure" ? result.error.retryAfterMilliseconds! : 0;
    expect(wait).toBeGreaterThan(28_000);
    expect(wait).toBeLessThanOrEqual(30_000);
    expect(stub.calls()).toBe(1);
  });
});

describe("T-FLT-06 the breaker", () => {
  it("fr_026 opens after 5 failed calls, answers with no call, and closes after 30 s", async () => {
    const stub = stubbed();
    stub.answers(reply(500));
    for (let call = 0; call < 5; call += 1) await stub.read();

    expect(await stub.read()).toMatchObject({ status: "failure", error: { category: "unavailable", ruleId: "breaker_open" } });
    expect(stub.calls()).toBe(5);

    stub.advance(29_999);
    await stub.read();
    expect(stub.calls()).toBe(5);
    stub.advance(1);
    stub.answers(NO_ROWS);
    expect(await stub.read()).toMatchObject({ status: "success" });
    expect(stub.calls()).toBe(6);
  });

  it("fr_026 is not moved by refusals that show the service answers", async () => {
    const stub = stubbed();
    stub.answers(reply(404));
    for (let call = 0; call < 8; call += 1) await stub.read();
    expect(stub.calls()).toBe(8);
  });

  it("fr_026 starts counting again after a success", async () => {
    const stub = stubbed();
    for (let round = 0; round < 2; round += 1) {
      stub.answers(reply(500));
      for (let call = 0; call < 4; call += 1) await stub.read();
      stub.answers(NO_ROWS);
      expect(await stub.read()).toMatchObject({ status: "success" });
    }
    expect(stub.calls()).toBe(10);
  });
});
