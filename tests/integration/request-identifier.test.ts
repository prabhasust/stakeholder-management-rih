// T051: one request identifier follows a job run from the run history to the flows mock (FR-004, IT-47, SIM-MCK-12, TS-05).
import { afterEach, describe, expect, it } from "vitest";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("request identifier", () => {
  it("is the same UUID in the run history, the CON-09 diagnostic and the flows mock request log", async () => {
    harness = await startServiceHarness({ items: (context) => [{ itemKey: `${context.requestIdentifier}-1` }, { itemKey: `${context.requestIdentifier}-2` }] });
    const started = await harness.call("POST", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.scenarioEngine });
    expect(started.status).toBe(202);
    await harness.service.idle();

    const reply = await harness.call("GET", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.scenarioEngine });
    const [entry] = (reply.body as { runs: RunHistoryEntry[] }).runs;
    expect(entry.requestIdentifier).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

    const diagnostics = harness.connector?.diagnostics().filter((diagnostic) => diagnostic.operation === "startFlow") ?? [];
    expect(diagnostics.length).toBe(2);
    expect(diagnostics.every((diagnostic) => diagnostic.requestIdentifier === entry.requestIdentifier)).toBe(true);

    const mockLog = harness.flows?.mock.manager.status(harness.flows.runId)?.requestLog ?? [];
    expect(mockLog.filter((logged) => logged.requestIdentifier === entry.requestIdentifier).length).toBeGreaterThanOrEqual(2);
  });
});
