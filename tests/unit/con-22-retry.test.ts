// What CON-22 retries, how long it waits and when it stops calling (F-040 FR-005; port contract "Retry rule" and
// "Breaker rule"). Tests: T-FLT-02, -03, -04 and -06 (unit halves), T-RET-01. The target is a scripted stub.
import "../support/offline-setup";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ConnectorDiagnostic, MessagingPort } from "../../connectors/azure-integration/port";
import { failureOf, hubMessage, valueOf } from "../helpers/con-22-connector";
import { lockedMessageReply, startStubTarget, type StubReply, type StubTarget } from "../helpers/con-22-stub-target";

let stub: StubTarget;
beforeAll(async () => { stub = await startStubTarget(); }, 60_000);
afterAll(async () => { await stub?.close(); });

const publish = (connector: MessagingPort) => connector.publishToQueue({ message: hubMessage() });
const gaps = () => stub.calls.slice(1).map((call, index) => call.at - stub.calls[index].at);

describe("t_flt_02 a Retry-After inside the budget", () => {
  it.each([["seconds", () => "1"], ["an HTTP date", () => new Date(Date.now() + 2000).toUTCString()]])(
    "is waited for, given as %s", async (_name, retryAfter) => {
      stub.script((_call, index) => (index === 0 ? { status: 429, headers: { "retry-after": retryAfter() } } : { status: 201 }));
      expect(valueOf(await publish(stub.connector())).outcome).toBe("published");
      expect(stub.calls).toHaveLength(2);
      expect(gaps()[0]).toBeGreaterThanOrEqual(990);
    });

  it("is not waited for when it is longer than the budget", async () => {
    stub.script(() => ({ status: 429, headers: { "retry-after": "30" } }));
    const result = await publish(stub.connector());
    expect(result).toMatchObject({ status: "failure", error: { category: "throttled", retryAfterMilliseconds: 30_000 } });
    expect(stub.calls).toHaveLength(1);
  });
});

describe("t_flt_04 what is retried", () => {
  it.each([[400, "bad_data"], [401, "unauthorised"], [403, "forbidden"], [404, "not_found"], [410, "conflict lock_lost"],
    [413, "bad_data"], [500, "unavailable"], [418, "unavailable"]])("%i is %s after one call", async (status, failure) => {
    stub.script(() => ({ status }));
    expect(failureOf(await publish(stub.connector()))).toBe(failure);
    expect(stub.calls).toHaveLength(1);
  });

  it("a refused connection is unavailable at once", async () => {
    const startedAt = Date.now();
    const connector = stub.connector({ variables: { CON22_SIMULATED_URL: "https://127.0.0.1:1" } });
    expect(failureOf(await publish(connector))).toBe("unavailable");
    expect(Date.now() - startedAt).toBeLessThan(400);
  });

  it.each([502, 503, 504])("%i is tried three times, waiting about 400 then 800 ms", async (status) => {
    stub.script(() => ({ status }));
    const result = await publish(stub.connector());
    expect(failureOf(result)).toBe("unavailable");
    expect(result.retryCount).toBe(2);
    expect(stub.calls).toHaveLength(3);
    const [first, second] = gaps();
    expect(first).toBeGreaterThanOrEqual(310);
    expect(first).toBeLessThan(640);
    expect(second).toBeGreaterThanOrEqual(630);
    expect(second).toBeLessThan(1300);
  });
});

describe("t_ret_01 a 410 on a retried delete or unlock", () => {
  const settle = (settlement: "done" | "give_back", lockedFor: number) => stub.connector({ variables: { CON22_ATTEMPT_TIMEOUT_MS: "300" } }).settle({
    source: "queue", messageId: "MSG-STUB-1", sequenceNumber: 1, lockToken: "33333333-3333-4333-8333-333333333333",
    lockedUntil: new Date(Date.now() + lockedFor).toISOString(), settlement,
  });
  const thenGone = (first: StubReply) => stub.script((_call, index) => (index === 0 ? first : { status: 410 }));

  it.each(["done", "give_back"] as const)("%s: after our own lost reply, with the lock still ours, it succeeded", async (settlement) => {
    thenGone("silence");
    expect(valueOf(await settle(settlement, 60_000))).toEqual({ messageId: "MSG-STUB-1", settlement });
    expect(stub.calls.map((call) => call.method)).toEqual(Array(2).fill(settlement === "done" ? "DELETE" : "PUT"));
  });

  it.each(["done", "give_back"] as const)("%s: after the lock has ended, nothing is claimed", async (settlement) => {
    thenGone("silence");
    expect(failureOf(await settle(settlement, 100))).toBe("timeout outcome_unknown");
  });

  it.each(["done", "give_back"] as const)("%s: on a first attempt or after a 503 the lock was lost", async (settlement) => {
    stub.script(() => ({ status: 410 }));
    expect(failureOf(await settle(settlement, 60_000))).toBe("conflict lock_lost");
    thenGone({ status: 503 });
    expect(failureOf(await settle(settlement, 60_000))).toBe("conflict lock_lost");
  });
});

describe("t_flt_03 and t_flt_06 the breaker", () => {
  const quick = { CON22_ATTEMPT_CAP: "1", CON22_BREAKER_OPEN_MS: "60000" };

  it("opens after five receives that each stop part way", async () => {
    const seen = new Set<string>();
    stub.script((call, index) => {
      const firstOfItsReceive = !seen.has(call.requestId);
      seen.add(call.requestId);
      return firstOfItsReceive ? lockedMessageReply(index + 1) : { status: 503 };
    });
    const diagnostics: ConnectorDiagnostic[] = [];
    const connector = stub.connector({ variables: quick, onDiagnostic: (diagnostic) => diagnostics.push(diagnostic) });
    for (let call = 1; call <= 5; call += 1) {
      expect(valueOf(await connector.receive({ from: "queue" })).interruptedBy).toEqual({ category: "unavailable" });
    }
    const made = stub.calls.length;
    expect(failureOf(await publish(connector))).toBe("unavailable circuit_open");
    expect(failureOf(await connector.health())).toBe("unavailable circuit_open");
    expect(stub.calls).toHaveLength(made);
    // Nothing a message said is written down: no id and no record.
    expect(JSON.stringify(diagnostics)).not.toMatch(/MSG-|TEST-RECORD/);
  });

  it.each([400, 403, 404, 410])("is not opened by %i, and a success starts the count again", async (status) => {
    const connector = stub.connector({ variables: quick });
    stub.script(() => ({ status }));
    for (let call = 1; call <= 6; call += 1) expect(failureOf(await publish(connector))).not.toContain("circuit_open");
    stub.script((_call, index) => (index === 4 ? { status: 201 } : { status: 503 }));
    for (let call = 1; call <= 9; call += 1) expect(failureOf(await publish(connector))).not.toContain("circuit_open");
    expect(stub.calls).toHaveLength(9);
  });
});
