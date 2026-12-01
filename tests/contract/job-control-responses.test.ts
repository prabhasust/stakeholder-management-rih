// Every reply of the job-control interface matches contracts/background/job-control.openapi.yaml exactly,
// undeclared properties refused (FR-004, FR-005, API-04; self-check "responses match the contract").
import { afterEach, describe, expect, it } from "vitest";
import { loadContractFile, schemaFromContract, validateAgainstSchema } from "../support/contract-shape";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { fixedItems, holdOneItemAside, START_PATH } from "../support/background-helpers";

const contract = loadContractFile("contracts/background/job-control.openapi.yaml");
const check = (schemaName: string, body: unknown): string[] => validateAgainstSchema(schemaFromContract(contract, schemaName), body, contract);

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("job-control replies", () => {
  it("validates the job list, the run history, one run and the 202 entry", async () => {
    harness = await startServiceHarness({ items: fixedItems(2) });
    const started = await harness.call("POST", START_PATH, { bearer: harness.bearer.scenarioEngine });
    expect(started.status).toBe(202);
    expect(check("RunHistoryEntry", started.body)).toEqual([]);
    await harness.service.idle();

    const jobs = await harness.call("GET", "/v1/jobs", { bearer: harness.bearer.scenarioEngine });
    expect(check("JobList", jobs.body)).toEqual([]);
    const runs = await harness.call("GET", `${START_PATH}?pageSize=1`, { bearer: harness.bearer.scenarioEngine });
    expect(check("RunHistoryPage", runs.body)).toEqual([]);
    const runId = (started.body as { runId: string }).runId;
    const one = await harness.call("GET", `/v1/runs/${runId}`, { bearer: harness.bearer.scenarioEngine });
    expect(check("RunHistoryEntry", one.body)).toEqual([]);
  });

  it("validates held-aside replies: the summary list, a discard, content and the send-back entry", async () => {
    harness = await startServiceHarness({ items: fixedItems(2) });
    const held = await holdOneItemAside(harness);
    const second = await harness.service.items.listForJob("synthetic-test-job");
    expect(second.length).toBe(2);

    harness.elevation.approve("elev-contract", "user-admin-1");
    const content = await harness.call("GET", `/v1/held-aside-items/${held.itemRef}/content`, { bearer: harness.bearer.administrator, headers: { "x-elevation-ref": "elev-contract" } });
    expect(content.status).toBe(200);
    expect(check("HeldAsideContent", content.body)).toEqual([]);

    const discard = await harness.call("POST", `/v1/held-aside-items/${held.itemRef}/discard`, { bearer: harness.bearer.administrator, body: { reasonCategory: "other" } });
    expect(discard.status).toBe(200);
    expect(check("HeldAsideItemSummary", discard.body)).toEqual([]);

    const otherHeld = (await harness.service.items.listForJob("synthetic-test-job")).find((item) => item.state === "held-aside");
    const sendBack = await harness.call("POST", `/v1/held-aside-items/${otherHeld?.itemRef}/send-back`, { bearer: harness.bearer.administrator });
    expect(sendBack.status).toBe(202);
    expect(check("RunHistoryEntry", sendBack.body)).toEqual([]);
    await harness.service.idle();
  });

  it("validates every problem reply: 400, 401, 403, 404, 409, 429 and 503", async () => {
    harness = await startServiceHarness({ rule: "client", rateLimitPerMinute: 40, items: fixedItems(1) });
    const admin = harness.bearer.administrator;
    const replies = [
      await harness.call("POST", START_PATH, { bearer: admin, body: { surprise: true } }),
      await harness.call("POST", START_PATH),
      await harness.call("GET", "/v1/jobs", { bearer: harness.bearer.hubUser }),
      await harness.call("GET", "/v1/jobs/no-such-job/runs", { bearer: admin }),
      await harness.call("GET", "/v1/held-aside-items/no-such-item/content", { bearer: admin, headers: { "x-elevation-ref": "none" } }),
    ];
    harness.audit.setDown(true);
    replies.push(await harness.call("POST", START_PATH, { bearer: admin }));
    harness.audit.setDown(false);
    expect(replies.map((reply) => reply.status)).toEqual([400, 401, 403, 404, 403, 503]);
    for (const reply of replies) expect(check("Problem", reply.body), `${reply.status}`).toEqual([]);
  });

  it("validates the 409 run-active and the 429 throttled problems", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    harness = await startServiceHarness({ rateLimitPerMinute: 3, items: fixedItems(1), fetchHook: async ({ count }) => { if (count === 1) await gate; } });
    expect((await harness.call("POST", START_PATH, { bearer: harness.bearer.scenarioEngine })).status).toBe(202);
    const overlap = await harness.call("POST", START_PATH, { bearer: harness.bearer.scenarioEngine });
    expect(overlap.status).toBe(409);
    expect(check("Problem", overlap.body)).toEqual([]);
    release();
    await harness.service.idle();

    await harness.call("GET", "/v1/jobs", { bearer: harness.bearer.scenarioEngine });
    const limited = await harness.call("GET", "/v1/jobs", { bearer: harness.bearer.scenarioEngine });
    expect(limited.status).toBe(429);
    expect(check("Problem", limited.body)).toEqual([]);
  });
});
