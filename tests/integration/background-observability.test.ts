// T085: what an operator can see (FR-004, BE-19, CF-11): one request identifier for a scheduled run end to end,
// readiness that shows an open circuit, and log lines that hold no payload. Metrics beyond the run history are
// not applicable in F-012 (no hosting; F-011).
import { afterEach, describe, expect, it } from "vitest";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { fixedItems, holdOneItemAside, runsOf } from "../support/background-helpers";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

const ALLOWED_LOG_FIELDS = new Set([
  "event", "runId", "jobId", "itemRef", "alertId", "requestIdentifier", "connectorId", "startedBy", "outcome", "failureCategory",
  "state", "circuit", "late", "itemsHandled", "itemsDone", "itemsHeldAside", "itemsRejected", "itemsWaiting", "retries", "refusedRecipientCount",
]);

describe("observability", () => {
  it("carries one UUID from the run history to the connector diagnostic and the mock request log for a scheduled run", async () => {
    harness = await startServiceHarness({ items: fixedItems(2) });
    harness.clock.advance(61 * 60_000);
    await harness.service.scheduler.tick();
    await harness.service.idle();

    const [entry] = await runsOf(harness);
    expect(entry.startedBy).toBe("schedule");
    const diagnosticIds = new Set(harness.connector?.diagnostics().map((diagnostic) => diagnostic.requestIdentifier));
    const mockIds = new Set((harness.flows?.mock.manager.status(harness.flows.runId)?.requestLog ?? []).map((logged) => logged.requestIdentifier));
    expect([...diagnosticIds]).toEqual([entry.requestIdentifier]);
    expect(mockIds.has(entry.requestIdentifier)).toBe(true);
  });

  it("shows circuit-open for CON-13 in readiness while CON-13 is down", async () => {
    harness = await startServiceHarness({ items: fixedItems(1) });
    expect(((await harness.call("GET", "/health/ready")).body as { status: string }).status).toBe("ok");

    harness.con13.setDown(true);
    await holdOneItemAside(harness);
    const ready = await harness.call("GET", "/health/ready");
    expect(ready.status).toBe(200);
    expect(ready.body).toMatchObject({ status: "degraded", dependencies: { "CON-13": "circuit-open", "CON-09": "ok" } });
  });

  it("shows circuit-open for CON-09 after the flows mock has been down", async () => {
    harness = await startServiceHarness({ items: fixedItems(2) });
    harness.flows?.mock.manager.setFault(harness.flows.runId, "down");
    await harness.call("POST", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.scenarioEngine });
    await harness.service.idle();
    const ready = await harness.call("GET", "/health/ready");
    expect((ready.body as { dependencies: Record<string, string> }).dependencies["CON-09"]).toBe("circuit-open");
  });

  it("writes log lines that hold identifiers, categories and counts only", async () => {
    harness = await startServiceHarness({
      items: () => [{ itemKey: "item-1", recipients: ["someone@example.test"], fields: { note: { value: "a sentence of business text", dataClass: "sensitive" } } }],
    });
    await harness.call("POST", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.scenarioEngine });
    await harness.service.idle();

    expect(harness.logLines.length).toBeGreaterThan(0);
    for (const line of harness.logLines) {
      const parsed = JSON.parse(line) as Record<string, unknown>;
      for (const name of Object.keys(parsed)) expect(ALLOWED_LOG_FIELDS.has(name), `${name} in a log line`).toBe(true);
    }
    const everything = harness.logLines.join("\n");
    expect(everything).not.toContain("someone@example.test");
    expect(everything).not.toContain("a sentence of business text");
    expect(everything).not.toContain("MOCK-TOKEN-");
  });
});
