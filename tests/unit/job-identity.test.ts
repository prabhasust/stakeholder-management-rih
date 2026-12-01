// T052: a job may use only the identity its connector's catalogue row allows (FR-003, NFR-SEC-A11, SIM-CON-06, TS-06).
import { describe, expect, it } from "vitest";
import { createCatalogueActsAs } from "../../services/background/src/adapters/catalogue-acts-as";
import { InMemoryRunHistoryStore } from "../../services/background/src/adapters/in-memory-run-history-store";
import { InMemoryWorkItemStore } from "../../services/background/src/adapters/in-memory-work-item-store";
import { SupportAlertOutbox } from "../../services/background/src/adapters/support-alert-outbox";
import type { Job } from "../../services/background/src/domain/job";
import { JobRunner } from "../../services/background/src/domain/job-runner";
import { createTestClock } from "../support/background-harness";
import { createCon13Double } from "../stand-ins/con-13-and-audit-log-double";

function jobUsing(connectorId: string): Job {
  return {
    jobId: "identity-test-job",
    schedule: { anchor: "2026-12-01T01:00:00.000Z", everyMinutes: 60 },
    connectors: [connectorId],
    identityByConnector: { [connectorId]: "service" },
    collectItems: async () => [],
    handleItem: async () => ({ status: "done", result: {}, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 }),
  };
}

function newRunner() {
  const history = new InMemoryRunHistoryStore();
  const runner = new JobRunner({
    history,
    items: new InMemoryWorkItemStore(),
    alerts: new SupportAlertOutbox(createCon13Double({ systemAcceptsGeneral: true })),
    clock: createTestClock("2026-12-01T00:00:00.000Z"),
    actsAs: createCatalogueActsAs(),
    connectorCircuits: {},
  });
  return { history, runner };
}

describe("job identity", () => {
  it("starts a job whose connector acts as the service (CON-09)", async () => {
    const { runner, history } = newRunner();
    expect(await runner.register(jobUsing("CON-09"))).toBe(true);
    expect(await history.listForJob("identity-test-job")).toHaveLength(0);
  });

  it("refuses at start-up a job that lists a connector which acts only as the signed-in user (CON-03)", async () => {
    const { runner, history } = newRunner();
    expect(await runner.register(jobUsing("CON-03"))).toBe(false);
    const [entry] = await history.listForJob("identity-test-job");
    expect(entry).toMatchObject({ outcome: "failed", failureCategory: "forbidden", itemsHandled: 0 });
    expect(runner.isEnabled("identity-test-job")).toBe(false);
  });

  it("refuses a connector that is not in the catalogue", async () => {
    const { runner } = newRunner();
    expect(await runner.register(jobUsing("CON-99"))).toBe(false);
  });
});
