// F-045 T103 (T-OBS-01; FR-014, FR-012, NFR-AVL-11, NFR-INT-03): one request id runs from a door call to the store and to the portal; each CON-15 call carries its run's request id; a failed
// read and a failed receipt check each leave a payload-free line with their failure word; and no log line holds a receipt id, a credential, a title or a name.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PublicFeedsPort } from "../../../connectors/public-sources/port";
import { createFailureResult } from "../../../connectors/shared/result";
import { PORTAL_SERVICE_PERSONA_ID } from "../../helpers/public-sources-harness";
import { B4_RECEIPT, B4_SECOND_RECEIPT, B4_SOURCE_ITEM, startReceiptBench, type ReceiptBench } from "../../helpers/policy-watch-receipt-bench";
import { startJobBench } from "../../helpers/policy-watch-job";

let rb: ReceiptBench;
let item: string;
beforeAll(async () => {
  rb = await startReceiptBench();
  item = rb.hubItemOf(B4_SOURCE_ITEM);
  expect((await rb.record(rb.lead, item, B4_RECEIPT)).status).toBe(200);
}, 180_000);
afterAll(async () => { await rb?.close(); });

const harness = () => rb.bench.harness;
const portalIds = () => harness().sources.portalMock.requestLog(harness().portalRun.runId).map((entry) => entry.requestIdentifier);

describe("T-OBS-01 one request id from the door to the target (fr_014, nfr_int_03)", () => {
  it("fr_014 each door call's request id is on every store request it made", async () => {
    const opened = await rb.open(rb.lead, item);
    const listed = await rb.list(rb.lead);
    const recorded = await rb.record(rb.lead, item, B4_SECOND_RECEIPT);
    for (const reply of [opened, listed, recorded]) expect(harness().storeRequestsOf(reply.requestId), `status ${reply.status}`).toBeGreaterThan(0);
  });

  it("fr_014 a receipt read at the portal carries the request id of the door call that asked for it", async () => {
    const opened = await rb.open(rb.lead, item);
    expect(opened.status).toBe(200);
    expect(portalIds()).toContain(opened.requestId);
  });

  it("fr_014 each read of the feeds carries the request identifier of the job's run, the one its history entry holds", async () => {
    const ids = harness().sources.feedsMock.requestLog(harness().feedsRun.runId).map((entry) => entry.requestIdentifier);
    expect(ids.length).toBeGreaterThan(0);
    const held = (await rb.bench.history.listForJob("policy-watch-read")).map((entry) => entry.requestIdentifier);
    expect(held.length).toBeGreaterThan(0);
    for (const id of ids) expect(held, id).toContain(id);
  });
});

describe("T-OBS-01 a failure leaves a payload-free line with its failure word (fr_012, nfr_avl_11)", () => {
  it("fr_012 a failed receipt check writes one diagnostic with the request id and the failure word, and nothing else", async () => {
    const before = harness().diagnosticLines.length;
    rb.failPortalWith("unavailable");
    let reply;
    try { reply = await rb.open(rb.lead, item); } finally { rb.failPortalWith(undefined); }
    const lines = harness().diagnosticLines.slice(before).map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line).toEqual({ diagnostic: "receipt_check_failed", requestId: reply.requestId, failureKind: "unavailable" });
    }
  });

  it("fr_012 a failed read of the feeds writes a line naming the job, the outcome and the failure category, and no item text", async () => {
    const injected: { category?: "unavailable" } = { category: "unavailable" };
    const failing = (port: PublicFeedsPort): PublicFeedsPort => ({
      ...port,
      readPolicyItems: async (...args) => (injected.category === undefined ? port.readPolicyItems(...args)
        : createFailureResult({ operation: "readPolicyItems", category: injected.category, durationMilliseconds: 1, retryCount: 0 })),
    });
    const bench = await startJobBench({ wrapFeeds: failing });
    try {
      expect((await bench.runOnce()).outcome).not.toBe("succeeded");
      const lines = bench.logged.filter((line) => line.event === "watch.read.failed");
      expect(lines).toHaveLength(1);
      expect(lines[0].fields).toMatchObject({ jobId: "policy-watch-read", outcome: "failed", failureCategory: "unavailable" });
      expect(Object.keys(lines[0].fields).sort()).toEqual(["failureCategory", "itemRef", "jobId", "outcome"].sort());
    } finally {
      await bench.close();
    }
  }, 120_000);
});

describe("T-OBS-01 no log line holds a receipt id, a credential, a title or a name (fr_014)", () => {
  it("fr_014 across the diagnostics of the doors and the job's lines, none holds one", () => {
    const everything = [...harness().diagnosticLines, ...rb.bench.logged.map((line) => JSON.stringify(line))].join("\n");
    expect(everything.length).toBeGreaterThan(0);
    const secrets = [B4_RECEIPT, B4_SECOND_RECEIPT, harness().portalRun.token(PORTAL_SERVICE_PERSONA_ID), "SIMULATED DATA", "MOCK-TOKEN"];
    for (const secret of secrets) expect(everything, secret).not.toContain(secret);
  });
});
