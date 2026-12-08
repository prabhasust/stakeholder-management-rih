// F-041 T037: the additive F-012 changes of CR-F041-04 (FR-013; data-model §4.3). A job may have its alerts name the
// item, and may be told when a held-aside item is sent back or discarded. Other jobs are unchanged.
import { afterEach, describe, expect, it } from "vitest";
import type { ItemOutcome, Job, WorkItem } from "../../services/background/src/domain/job";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { loadContractFile, schemaFromContract, validateAgainstSchema } from "../support/contract-shape";

const document = loadContractFile("specs/012-background-service-and-scheduled/contracts/job-events.schema.json");

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

const nothing = { retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 };

/** A job with one item that fails until `outcome` is changed, noting what it was told and when. */
function failingJob(jobId: string, change: Partial<Job> = {}) {
  const seen = { runIds: [] as string[], order: [] as string[] };
  const state = { outcome: { status: "failed", category: "unavailable", ...nothing } as ItemOutcome };
  const item: WorkItem = {
    itemRef: `${jobId}:one`, jobId, state: "pending", scope: "network", sensitivity: "general", dataClass: "general", attempts: 0,
  };
  const job: Job = {
    jobId,
    schedule: { anchor: "2026-12-01T01:00:00.000Z", everyMinutes: 60 },
    connectors: [],
    identityByConnector: {},
    collectItems: async () => [item],
    async handleItem(_item, context) {
      seen.runIds.push(context.runId);
      seen.order.push("handled");
      return state.outcome;
    },
    ...change,
  };
  return { job, seen, state, itemRef: item.itemRef };
}

async function runOnce(current: ServiceHarness, job: Job) {
  const started = await current.service.runner.start(job, { startedBy: "manual" });
  return started.done;
}

async function startWith(...jobs: Job[]): Promise<ServiceHarness> {
  harness = await startServiceHarness({ withFlowsMock: false, extraJobs: jobs });
  return harness;
}

describe("the item in a support alert", () => {
  it("is named only for a job that asks for it, and the alert fits the contract", async () => {
    const naming = failingJob("naming-job", { alertNamesItem: true });
    const quiet = failingJob("quiet-job");
    const current = await startWith(naming.job, quiet.job);

    const namingRun = await runOnce(current, naming.job);
    await runOnce(current, quiet.job);

    const [named, plain] = current.con13.received;
    expect(named).toMatchObject({ jobId: "naming-job", runId: namingRun.runId, itemRef: naming.itemRef });
    expect(plain).toMatchObject({ jobId: "quiet-job" });
    expect(plain).not.toHaveProperty("itemRef");
    expect(document.$id).toBe("urn:srih:f012:job-events:1.1.0");
    for (const alert of [named, plain]) {
      expect(validateAgainstSchema(schemaFromContract(document, "SupportAlert"), alert, document)).toEqual([]);
    }
  });
});

describe("the run identifier", () => {
  it("is in the context of every item", async () => {
    const { job, seen } = failingJob("naming-job");
    const current = await startWith(job);

    const run = await runOnce(current, job);

    expect(seen.runIds).toEqual([run.runId]);
  });
});

describe("what a job is told about a held-aside item", () => {
  async function heldAside() {
    const told: Array<{ call: string; itemRef: string; audited: boolean }> = [];
    let current: ServiceHarness | undefined;
    const note = (call: string) => async (item: WorkItem) => {
      const action = call === "sent-back" ? "held-aside.send-back" : "held-aside.discard";
      told.push({ call, itemRef: item.itemRef, audited: current!.audit.records.some((record) => record.action === action) });
      job.seen.order.push(call);
    };
    const job = failingJob("naming-job", { onSentBack: note("sent-back"), onDiscarded: note("discarded") });
    current = await startWith(job.job);
    await runOnce(current, job.job);
    return { current, job, told };
  }

  it("hears of a send-back after it is audited and before the new run", async () => {
    const { current, job, told } = await heldAside();
    job.state.outcome = { status: "done", result: {}, ...nothing };

    await current.call("POST", `/v1/held-aside-items/${job.itemRef}/send-back`, { bearer: current.bearer.administrator });
    await current.service.idle();

    expect(told).toEqual([{ call: "sent-back", itemRef: job.itemRef, audited: true }]);
    expect(job.seen.order).toEqual(["handled", "sent-back", "handled"]);
  });

  it("hears of a discard after it is audited", async () => {
    const { current, job, told } = await heldAside();

    await current.call("POST", `/v1/held-aside-items/${job.itemRef}/discard`, {
      bearer: current.bearer.administrator, body: { reasonCategory: "no-longer-needed" },
    });

    expect(told).toEqual([{ call: "discarded", itemRef: job.itemRef, audited: true }]);
  });

  it("hears nothing when the caller is refused", async () => {
    const { current, job, told } = await heldAside();

    const reply = await current.call("POST", `/v1/held-aside-items/${job.itemRef}/send-back`, { bearer: current.bearer.hubUser });

    expect(reply.status).toBe(403);
    expect(told).toEqual([]);
  });
});
