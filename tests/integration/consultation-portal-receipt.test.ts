// T044: CON-16 `readSubmissionReceipt` against the portal mock (FR-005, US3-1, US3-2, SIM-CON-04; T-RCP-01, T-RCP-02).
// The expected receipts come from the portal seed and are checked against the answer key's text. The mock is started on
// port 0 by the harness, so no identity-seed review record is needed.
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SubmissionReceipt } from "../../connectors/public-sources/port";
import { answerKeyEntry, startPublicSources, type PublicSourcesHarness } from "../helpers/public-sources-harness";
import { connectPortal, PORTAL_SOURCE_ID } from "../helpers/public-sources-connectors";
import { receiptOfSeededSubmission } from "../helpers/public-sources-expected";

const SEEDED_RECEIPT_ID = "RCPT-740001XX";
const SECOND_SEEDED_RECEIPT_ID = "RCPT-740002XX";
const UNKNOWN_RECEIPT_ID = "RCPT-ZZZZZZZZ";
const CONTEXT = { sourceId: PORTAL_SOURCE_ID };

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

describe("T-RCP-01 a seeded receipt is read with its five fields (FR-005, US3-1)", () => {
  it("fr_005 PACK-ITEM-740001 comes back as the answer key says: under_review on the B4 consultation", async () => {
    const { port } = await connectPortal(harness, harness.newRun("portal"));

    const result = await port.readSubmissionReceipt(CONTEXT, SEEDED_RECEIPT_ID);

    const receipt = receiptOfSeededSubmission("PACK-ITEM-740001");
    expect(answerKeyEntry("PACK-ITEM-740001")?.expectedConnectorResults[0].expected)
      .toBe("Receipt RCPT-740001XX, status under_review, consultation PACK-ITEM-730001");
    expect(result).toMatchObject({ status: "success", value: receipt });
    expect(receipt.status).toBe("under_review");
  });

  it("fr_005 PACK-ITEM-740002 comes back as received, and the receipt holds exactly the five fields", async () => {
    const { port } = await connectPortal(harness, harness.newRun("portal"));

    const result = await port.readSubmissionReceipt(CONTEXT, SECOND_SEEDED_RECEIPT_ID);

    expect(result.status === "success" && result.value).toEqual(receiptOfSeededSubmission("PACK-ITEM-740002"));
    expect(result.status === "success" && Object.keys(result.value).sort())
      .toEqual(["consultationItemId", "consultationTitle", "lodgedAt", "receiptId", "status"]);
  });
});

describe("T-RCP-02 an unknown receipt, a malformed one and a reply that is not a receipt (FR-005, US3-2)", () => {
  it("fr_005 a well-formed receipt the portal does not hold is not_found", async () => {
    const { port } = await connectPortal(harness, harness.newRun("portal"));

    const result = await port.readSubmissionReceipt(CONTEXT, UNKNOWN_RECEIPT_ID);

    expect(result).toMatchObject({ status: "failure", error: { category: "not_found" } });
  });

  it.each(["", "740001XX", "RCPT-740001x", "RCPT-740001XXX", "rcpt-740001XX", "RCPT-740001XX/status"])(
    "fr_005 the malformed receipt id %j is bad_data naming receiptId, and no request is made", async (malformed) => {
      const run = harness.newRun("portal");
      const { port, credentialAsks } = await connectPortal(harness, run);

      const result = await port.readSubmissionReceipt(CONTEXT, malformed);

      expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "receiptId" } });
      expect(harness.portalMock.requestLog(run.runId)).toHaveLength(0);
      expect(credentialAsks()).toBe(0);
    });

  it("fr_005 with the portal's bad_data fault on, a reply that fails the receipt schema is bad_data and returns no receipt", async () => {
    const run = harness.newRun("portal");
    harness.setFault(run, "bad_data");
    const { port } = await connectPortal(harness, run);

    const result = await port.readSubmissionReceipt(CONTEXT, SEEDED_RECEIPT_ID);

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    expect(result).not.toHaveProperty("value");
  });

  describe("a source that answers with a receipt-shaped object that breaks the schema", () => {
    let source: Server;
    let sourceAddress = "";
    let body: unknown = {};
    beforeAll(async () => {
      source = createServer((_request, response) => {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify(body));
      });
      await new Promise<void>((resolve) => source.listen(0, "127.0.0.1", resolve));
      const address = source.address();
      sourceAddress = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
    });
    afterAll(async () => { await new Promise<void>((resolve) => source.close(() => resolve())); });

    const goodReceipt: SubmissionReceipt = receiptOfSeededSubmission("PACK-ITEM-740001");
    it.each([
      ["a status that is not one of the three", { ...goodReceipt, status: "approved" }],
      ["a missing field", { ...goodReceipt, consultationTitle: undefined }],
      ["a receipt id of the wrong form", { ...goodReceipt, receiptId: "RCPT-123" }],
      ["a field the contract does not declare", { ...goodReceipt, text: "a lodged text" }],
      ["an array instead of an object", [goodReceipt]],
    ])("fr_005 %s is bad_data and returns no receipt", async (_what, reply) => {
      body = reply;
      const { port } = await connectPortal(harness, harness.newRun("portal"), {
        approvedSources: [{ sourceId: PORTAL_SOURCE_ID, baseAddress: sourceAddress, processingLocation: "Australia" }],
      });

      const result = await port.readSubmissionReceipt(CONTEXT, SEEDED_RECEIPT_ID);

      expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    });
  });
});
