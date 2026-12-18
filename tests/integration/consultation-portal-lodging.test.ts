// T045: a person lodges by hand at the portal mock, and CON-16 reads what was lodged (FR-005, FR-020, US3-5; T-LDG-02).
// The hub never lodges: the lodging here is a raw call with a seeded hub user's credential, issued on the run. CON-16
// has no lodge operation, so reading is all it does.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  SEEDED_LODGER_ID, SIMULATION_NOW, startPublicSources, TEST_PERSONA_ID, type PublicSourcesHarness, type SourceRun,
} from "../helpers/public-sources-harness";
import { connectPortal, PORTAL_SOURCE_ID } from "../helpers/public-sources-connectors";

const OPEN_CONSULTATION = "PACK-ITEM-730001";
const MARKING = "SIMULATED DATA – NOT A REAL COMMUNICATION";
const LODGED_TEXT = `We ask for a longer reply period. ${MARKING}`;
const CONTEXT = { sourceId: PORTAL_SOURCE_ID };

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

interface Receipt { receiptId: string; lodgedAt: string; status: string }

/** One lodging by the seeded hub user, as a person would do it in the portal. */
async function lodgeByHand(run: SourceRun, idempotencyKey: string): Promise<Receipt> {
  const reply = await harness.call(run, "POST", "/gov/submissions", run.token(SEEDED_LODGER_ID), {
    body: { consultationItemId: OPEN_CONSULTATION, text: LODGED_TEXT },
    headers: { "Idempotency-Key": idempotencyKey },
  });
  expect(reply.status).toBe(201);
  return reply.body as Receipt;
}

describe("T-LDG-02 a seeded user lodges by hand and CON-16 reads the receipt (FR-005, FR-020, US3-5)", () => {
  it("fr_005 the new receipt is read back as received, on the consultation lodged at, at the run's time", async () => {
    const run = harness.newRun("portal");
    const lodged = await lodgeByHand(run, randomUUID());
    const { port } = await connectPortal(harness, run);

    const result = await port.readSubmissionReceipt(CONTEXT, lodged.receiptId);

    expect(result.status).toBe("success");
    expect(result.status === "success" && result.value).toEqual({
      receiptId: lodged.receiptId,
      lodgedAt: SIMULATION_NOW.toISOString(),
      status: "received",
      consultationItemId: OPEN_CONSULTATION,
      consultationTitle: expect.stringContaining("Consultation on network investment planning"),
    });
  });

  it("fr_020 the same Idempotency-Key gives the same receipt, and CON-16 reads one submission", async () => {
    const run = harness.newRun("portal");
    const key = randomUUID();
    const first = await lodgeByHand(run, key);
    const again = await lodgeByHand(run, key);
    const { port } = await connectPortal(harness, run);

    const read = await port.readSubmissionReceipt(CONTEXT, again.receiptId);

    expect(again.receiptId).toBe(first.receiptId);
    expect(read.status === "success" && read.value.receiptId).toBe(first.receiptId);
    const status = await harness.call(run, "GET", "/status", run.token(TEST_PERSONA_ID));
    // Three submissions are seeded since F-045 (T035) added 740004; the one lodging makes the fourth.
    expect((status.body as { counts: { submissions: number } }).counts.submissions).toBe(4);
  });

  it("fr_005 another run does not hold the receipt: it is not_found there", async () => {
    const lodgingRun = harness.newRun("portal");
    const lodged = await lodgeByHand(lodgingRun, randomUUID());
    const { port } = await connectPortal(harness, harness.newRun("portal"));

    const result = await port.readSubmissionReceipt(CONTEXT, lodged.receiptId);

    expect(result).toMatchObject({ status: "failure", error: { category: "not_found" } });
  });
});
