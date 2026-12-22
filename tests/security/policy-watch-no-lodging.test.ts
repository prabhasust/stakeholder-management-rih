// F-045 T074 (T-OPS-01; FR-011, NFR-INT-13, US3-5): the hub never lodges a submission. A person lodges at the portal; the hub only reads the receipt.
//   - In a full simulated run (a watch read, a receipt recorded, an item opened, a list read) the portal log holds no write made with the service identity.
//   - The contract has no operation that lodges, and the CON-16 port offers none.
//   - No screen of the feature offers to lodge.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { operationIdsInContract } from "../helpers/policy-watch-contract";
import { B4_RECEIPT, B4_SOURCE_ITEM, startReceiptBench, type ReceiptBench } from "../helpers/policy-watch-receipt-bench";

const WEB_FEATURE = "apps/web/src/features/policy-watch";
const WRITE_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

const sourceFilesOf = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "__tests__") return [];
    const path = join(folder, entry.name);
    return entry.isDirectory() ? sourceFilesOf(path) : /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });

describe("T-OPS-01 the hub only reads receipts; it never lodges (fr_011, nfr_int_13)", () => {
  let rb: ReceiptBench;
  beforeAll(async () => {
    rb = await startReceiptBench();
    const b4 = rb.hubItemOf(B4_SOURCE_ITEM);
    expect((await rb.record(rb.lead, b4, B4_RECEIPT)).status).toBe(200);
    await rb.changeAtPortal(B4_RECEIPT, "closed");
    rb.bench.advance(10 * 60_000);
    expect((await rb.open(rb.lead, b4)).status).toBe(200);
    expect((await rb.list(rb.lead)).status).toBe(200);
    expect((await rb.bench.runOnce()).outcome).toBe("succeeded");
  }, 120_000);
  afterAll(async () => { await rb?.close(); });

  it("us3_5 the portal log has 0 writes with origin service_identity, and the hub's reads of the portal are all GETs of one receipt", () => {
    const { harness } = rb.bench;
    const log = harness.sources.portalMock.requestLog(harness.portalRun.runId);
    expect(log.filter((entry) => WRITE_METHODS.includes(entry.method) && entry.origin === "service_identity")).toEqual([]);
    expect(log.filter((entry) => entry.origin === "service_identity").every((entry) => entry.method === "GET" && entry.path === "/gov/submissions/{receiptId}")).toBe(true);
    // The test's own status change is in the log under another origin: the log can show a write, so its absence above means something.
    expect(log.some((entry) => entry.method === "PUT" && entry.origin !== "service_identity")).toBe(true);
  });

  it("fr_011 the contract has no operation that lodges, sends or submits", () => {
    const ids = operationIdsInContract();
    expect(ids).toHaveLength(7);
    expect(ids.filter((id) => /lodge|submit|send|post/i.test(id))).toEqual([]);
  });

  it("fr_011 the CON-16 port offers only the receipt read", async () => {
    const { harness } = rb.bench;
    const ports = harness.receiptPorts();
    expect(ports.length).toBeGreaterThan(0);
    for (const port of ports) {
      expect(Object.keys(port).sort()).toEqual(["capabilities", "health", "readSubmissionReceipt"]);
      expect(port.capabilities()).toEqual(expect.arrayContaining(["readSubmissionReceipt"]));
      expect(port.capabilities().filter((name) => /lodge|submit|write/i.test(name))).toEqual([]);
    }
  });

  it("us3_5 no screen of the feature offers to lodge a submission", () => {
    const offering = /lodge a submission|make a submission|submit a submission|submit your submission|lodgeSubmission/i;
    const files = sourceFilesOf(WEB_FEATURE);
    expect(files.length).toBeGreaterThan(5);
    expect(files.filter((file) => offering.test(readFileSync(file, "utf8")))).toEqual([]);
  });
});
