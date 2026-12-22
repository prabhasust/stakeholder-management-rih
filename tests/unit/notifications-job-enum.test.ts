// T025 (FR-042, FR-045): `outcome_unknown` is a failure category every list of categories accepts, and the
// simulated start gives the recipient guard the seeded hub users instead of an empty list.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { InMemoryRunHistoryStore } from "../../services/background/src/adapters/in-memory-run-history-store";
import { InMemoryWorkItemStore } from "../../services/background/src/adapters/in-memory-work-item-store";
import { SupportAlertOutbox } from "../../services/background/src/adapters/support-alert-outbox";
import { createCatalogueActsAs } from "../../services/background/src/adapters/catalogue-acts-as";
import type { Job } from "../../services/background/src/domain/job";
import { JobRunner } from "../../services/background/src/domain/job-runner";
import { startSimulatedBackground } from "../../scripts/start-background-simulated";
import { createTestClock } from "../support/background-harness";
import { createCon13Double } from "../stand-ins/con-13-and-audit-log-double";

const JOB_CONTROL = "specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml";
const JOB_EVENTS = "specs/012-background-service-and-scheduled/contracts/job-events.schema.json";

/** A job with one item whose delivery ends with the Teams call possibly having reached its target. */
function jobEndingOutcomeUnknown(): Job {
  return {
    jobId: "notify-enum-test",
    schedule: { anchor: "2026-12-01T01:00:00.000Z", everyMinutes: 1 },
    connectors: ["CON-09"],
    identityByConnector: { "CON-09": "service" },
    collectItems: async () => [
      { itemRef: "notify-enum-test:one", jobId: "notify-enum-test", state: "pending", scope: "network", sensitivity: "general", dataClass: "general", attempts: 0 },
    ],
    handleItem: async () => ({ status: "failed", category: "outcome_unknown", retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 }),
  };
}

describe("T025 outcome_unknown is a valid failure category", () => {
  it("is recorded as the run's failure category and the item is held aside", async () => {
    const history = new InMemoryRunHistoryStore();
    const runner = new JobRunner({
      history,
      items: new InMemoryWorkItemStore(),
      alerts: new SupportAlertOutbox(createCon13Double({ systemAcceptsGeneral: true })),
      clock: createTestClock("2026-12-01T00:00:00.000Z"),
      actsAs: createCatalogueActsAs(),
      connectorCircuits: {},
    });
    const job = jobEndingOutcomeUnknown();
    await runner.register(job);
    const started = await runner.start(job, { startedBy: "schedule" });
    const finished = await started.done;
    expect(finished).toMatchObject({ outcome: "failed", failureCategory: "outcome_unknown", itemsHeldAside: 1 });
  });

  it("is listed in both F-012 contract files", () => {
    expect(readFileSync(JOB_CONTROL, "utf8")).toMatch(/FailureCategory:[\s\S]*?enum: \[[^\]]*outcome_unknown/);
    const events = JSON.parse(readFileSync(JOB_EVENTS, "utf8")) as { $defs: { FailureCategory: { enum: string[] } } };
    expect(events.$defs.FailureCategory.enum).toContain("outcome_unknown");
  });
});

describe("T025 the simulated start knows the seeded hub users", () => {
  it("accepts a seeded hub user as a recipient and refuses a stranger", async () => {
    const seeded = JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: { hubUserId: string }[] };
    const started = await startSimulatedBackground({ port: 0 });
    try {
      const directory = started.hubUsers;
      expect(await directory.isHubUser(seeded.seededHubUsers[0].hubUserId)).toBe(true);
      expect(await directory.isHubUser("not-a-seeded-user")).toBe(false);
    } finally {
      await started.service.stop();
    }
  });
});
