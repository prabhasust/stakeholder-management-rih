// F-032 T055 (T-START-01, Phase 5 part: the mock and the sending job; FR-043, FR-018, NFR-SEC-A11): the started system serves the Teams mock
// and registers the `notification-send` job. F-012's catalogue check passes for the job only with the catalogue's wording, and the job is
// refused at registration when a listing is missing (OI-F032-SVC-OUTBOX). The job reads no business record. The closing part (the five
// notification paths served by the started backend) is `notifications-start-doors.test.ts`, which is expected red until T126.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createCatalogueActsAs } from "../../services/background/src/adapters/catalogue-acts-as";
import { InMemoryRunHistoryStore } from "../../services/background/src/adapters/in-memory-run-history-store";
import { InMemoryWorkItemStore } from "../../services/background/src/adapters/in-memory-work-item-store";
import { findIdentityProblems } from "../../services/background/src/domain/job";
import { JobRunner } from "../../services/background/src/domain/job-runner";
import { NOTIFICATION_DELIVERY_LISTING, NOTIFICATION_SEND_JOB_ID, TEAMS_SEND_LISTING } from "../../services/background/src/jobs/notification-send";
import { sendRequest } from "../helpers/identity-mock-harness";
import type { StartedSystem } from "../helpers/started-system";
import { startJobWorld } from "../support/notification-job-world";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const CATALOGUE = "governance/semantics/integration-catalogue.yaml";

describe("T-START-01 the started system serves the Teams mock and registers the job", () => {
  it("fr_018 the Teams mock is up with its seed loaded, on the port the start gave it", async () => {
    expect(system.teamsMock.baseUrl).toMatch(/^https:\/\/127\.0\.0\.1:\d+\/v1\.0$/);
    expect(system.teamsMock.mock.seedSummary(system.teamsMock.runId)).toBeTruthy();
    expect(system.addresses["teams-mock"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
  });

  it("fr_043 `notification-send` is registered with the background service, every minute", () => {
    const job = system.background.service.runner.getJob(NOTIFICATION_SEND_JOB_ID);
    expect(job).toBeDefined();
    expect(job?.schedule.everyMinutes).toBe(1);
    expect(job?.connectors).toEqual(["CON-08", "CON-04"]);
  });
});

describe("the catalogue check (OI-F032-SVC-OUTBOX)", () => {
  const job = () => system.background.service.runner.getJob(NOTIFICATION_SEND_JOB_ID)!;

  it("passes with the catalogue as it is", () => {
    expect(findIdentityProblems(job(), createCatalogueActsAs(CATALOGUE))).toEqual([]);
  });

  /** A copy of the catalogue with one of the job's words taken out. */
  function catalogueWithout(words: string): string {
    const text = readFileSync(CATALOGUE, "utf8");
    expect(text, `the catalogue holds "${words}"`).toContain(words);
    const folder = mkdtempSync(join(tmpdir(), "srih-catalogue-"));
    const path = join(folder, "integration-catalogue.yaml");
    writeFileSync(path, text.replaceAll(words, "a use that is not listed"));
    return path;
  }

  it.each([NOTIFICATION_DELIVERY_LISTING, TEAMS_SEND_LISTING])("is refused at registration when the catalogue lacks %s", async (words) => {
    const problems = findIdentityProblems(job(), createCatalogueActsAs(catalogueWithout(words)));
    expect(problems.length).toBeGreaterThan(0);

    const runner = new JobRunner({
      history: new InMemoryRunHistoryStore(), items: new InMemoryWorkItemStore(), alerts: { raise: async () => undefined } as never,
      clock: { now: () => new Date(), wait: async () => undefined }, actsAs: createCatalogueActsAs(catalogueWithout(words)), connectorCircuits: {},
    });
    expect(await runner.register(job())).toBe(false);
  });
});

describe("the job reads no business record", () => {
  it("fr_043 the store refuses the job's own token a read of a commitment", async () => {
    const reply = await sendRequest(Buffer.from(system.recordsMock.certificatePem), `${system.recordsMock.baseUrl}/api/data/v9.2/srih_commitments?$top=1`, {
      method: "GET", headers: { authorization: `Bearer ${system.recordsMock.run.notificationJobToken}` },
    });
    expect([401, 403]).toContain(reply.status);
  });
});
