// T080: a job's field of a class the target is not approved for is left out, by name only, and a connector
// target recorded outside Australia cannot be enabled (FR-008, NFR-INT-08, IT-48, IT-49, TS-18, TS-19 at job level).
import { afterEach, describe, expect, it } from "vitest";
import { createCatalogueActsAs } from "../../services/background/src/adapters/catalogue-acts-as";
import { InMemoryRunHistoryStore } from "../../services/background/src/adapters/in-memory-run-history-store";
import { InMemoryWorkItemStore } from "../../services/background/src/adapters/in-memory-work-item-store";
import { SupportAlertOutbox } from "../../services/background/src/adapters/support-alert-outbox";
import type { Job } from "../../services/background/src/domain/job";
import { JobRunner } from "../../services/background/src/domain/job-runner";
import { createCon13Double } from "../stand-ins/con-13-and-audit-log-double";
import { createTestClock, startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { runNow } from "../support/background-helpers";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

const SENSITIVE_VALUE = "value-that-must-not-be-recorded";

describe("job data classes", () => {
  it("omits a field of a class the target is not approved for and records its name, never its value", async () => {
    harness = await startServiceHarness({
      items: () => [{ itemKey: "item-1", fields: { reminderNote: { value: SENSITIVE_VALUE, dataClass: "sensitive" } } }],
    });
    const run = await runNow(harness);
    expect(run.omittedFieldNames).toEqual(["reminderNote"]);
    expect(run.outcome).toBe("succeeded");

    const mockLog = harness.flows?.mock.manager.status(harness.flows.runId)?.requestLog ?? [];
    expect(JSON.stringify([run, mockLog, harness.logLines])).not.toContain(SENSITIVE_VALUE);
    expect(mockLog.some((entry) => entry.fieldNames.includes("reminderNote"))).toBe(false);
  });

  it("cannot enable a job whose connector target is recorded outside Australia", async () => {
    const history = new InMemoryRunHistoryStore();
    const runner = new JobRunner({
      history,
      items: new InMemoryWorkItemStore(),
      alerts: new SupportAlertOutbox(createCon13Double({ systemAcceptsGeneral: true })),
      clock: createTestClock("2026-12-01T00:00:00.000Z"),
      actsAs: createCatalogueActsAs(),
      connectorCircuits: {},
      processingLocation: (connectorId) => (connectorId === "CON-09" ? "Region outside Australia (test)" : undefined),
    });
    const job: Job = {
      jobId: "residency-test-job",
      schedule: { anchor: "2026-12-01T01:00:00.000Z", everyMinutes: 60 },
      connectors: ["CON-09"],
      identityByConnector: { "CON-09": "service" },
      collectItems: async () => [],
      handleItem: async () => ({ status: "done", result: {}, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 }),
    };
    expect(await runner.register(job)).toBe(false);
    expect(runner.isEnabled("residency-test-job")).toBe(false);
    const [entry] = await history.listForJob("residency-test-job");
    expect(entry).toMatchObject({ outcome: "failed", failureCategory: "forbidden" });
  });

  it("enables a job whose connector target is in Australia, as the catalogue records for SYS-007", async () => {
    harness = await startServiceHarness();
    expect(harness.service.runner.isEnabled("synthetic-test-job")).toBe(true);
  });
});
