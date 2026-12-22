// T019: the portal mock (SYS-023) over raw HTTP, rules PP-01 to PP-09, and T-LDG-01 (FR-006, FR-020, FR-023;
// NFR-INT-13; T-CTR-01, T-SEED-02). Every reply is checked against the contract the mock names; `call` throws on a
// mismatch. The hub never lodges: only a seeded hub user's token may (PP-02).
import { createHash, randomUUID } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { contractPath } from "../../mocks/sys-023-consultation-portal/description";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import {
  FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, SEEDED_LODGER_ID, SIMULATION_NOW, TEST_PERSONA_ID,
  startPublicSources, type PublicSourcesHarness, type SourceRun,
} from "../helpers/public-sources-harness";

const OPEN_CONSULTATION = "PACK-ITEM-730001";
const CLOSED_CONSULTATION = "PACK-ITEM-730002";
const MARKING = "SIMULATED DATA – NOT A REAL COMMUNICATION";
const SEEDED_RECEIPT = "RCPT-740001XX";

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

interface Receipt { receiptId: string; lodgedAt: string; status: string; consultationItemId: string; consultationTitle: string }

const lodgingBody = (consultationItemId = OPEN_CONSULTATION, text = `We ask for a longer reply period. ${MARKING}`) => ({ consultationItemId, text });
const withKey = (key: string | null = randomUUID()) => ({ "Idempotency-Key": key });

/** One lodging by the seeded hub user (the only persona that may lodge). */
const lodge = (run: SourceRun, body: unknown = lodgingBody(), key: string | null = randomUUID()) =>
  harness.call(run, "POST", "/gov/submissions", run.token(SEEDED_LODGER_ID), { body, headers: withKey(key) });
const readReceipt = (run: SourceRun, receiptId: string) =>
  harness.call(run, "GET", `/gov/submissions/${receiptId}`, run.token(PORTAL_SERVICE_PERSONA_ID));
const setStatus = (run: SourceRun, receiptId: string, status: string) =>
  harness.call(run, "PUT", `/gov/submissions/${receiptId}/status`, run.token(TEST_PERSONA_ID), { body: { status } });
const statusView = async (run: SourceRun) =>
  (await harness.call(run, "GET", "/status", run.token(TEST_PERSONA_ID))).body as {
    counts: { submissions: number }; requests: Array<{ path: string; persona: string; status: number; origin: string }>;
  };

describe("T-CTR-01 the portal mock names this feature's contract (FR-022)", () => {
  it("serves the contract file of this feature", () => {
    expect(contractPath).toBe("specs/037-public-feeds-and-consultation/contracts/consultation-portal-mock.openapi.yaml");
  });
});

describe("PP-02 and PP-03 a seeded hub user lodges (FR-020, T-LDG-02)", () => {
  it("answers 201 with a RCPT- receipt received at the simulated now, which CON-16's identity can then read", async () => {
    const run = harness.newRun("portal");
    const reply = await lodge(run);
    const receipt = reply.body as Receipt;

    expect(reply.status).toBe(201);
    expect(receipt.receiptId).toBe(`RCPT-${createHash("sha256").update(`${run.runId}1`).digest("hex").slice(0, 8).toUpperCase()}`);
    expect(receipt.status).toBe("received");
    expect(receipt.lodgedAt).toBe(SIMULATION_NOW.toISOString());
    expect(receipt.consultationItemId).toBe(OPEN_CONSULTATION);
    expect(receipt.consultationTitle).toContain("Consultation on network investment planning");

    const read = await readReceipt(run, receipt.receiptId);
    expect(read.status).toBe(200);
    expect(read.body).toEqual(receipt);
  });

  it("gives a second lodging a different receipt", async () => {
    const run = harness.newRun("portal");
    const first = (await lodge(run)).body as Receipt;
    const second = (await lodge(run)).body as Receipt;
    expect(second.receiptId).not.toBe(first.receiptId);
  });

  it("records a lodging at a closed consultation as received (PP-04)", async () => {
    const run = harness.newRun("portal");
    const reply = await lodge(run, lodgingBody(CLOSED_CONSULTATION));
    expect(reply.status).toBe(201);
    expect((reply.body as Receipt).status).toBe("received");
  });
});

describe("T-LDG-01 and PP-02 the hub identity never lodges (FR-006, NFR-INT-13)", () => {
  it("answers 403 hub_identity_lodging_refused to CON-16's identity and the test persona, logs both and adds nothing", async () => {
    const run = harness.newRun("portal");
    const before = (await statusView(run)).counts.submissions;

    for (const persona of [PORTAL_SERVICE_PERSONA_ID, TEST_PERSONA_ID, FEEDS_SERVICE_PERSONA_ID]) {
      const reply = await harness.call(run, "POST", "/gov/submissions", run.token(persona), { body: lodgingBody(), headers: withKey() });
      expect(reply.status, persona).toBe(403);
      expect(reply.body).toMatchObject({ type: "hub_identity_lodging_refused" });
    }

    const view = await statusView(run);
    expect(view.counts.submissions).toBe(before);
    const refused = view.requests.filter((entry) => entry.path === "/gov/submissions" && entry.status === 403);
    expect(refused.map((entry) => entry.persona)).toEqual([PORTAL_SERVICE_PERSONA_ID, TEST_PERSONA_ID, FEEDS_SERVICE_PERSONA_ID]);
  });
});

describe("PP-05 and PP-08 what a lodging must hold", () => {
  it("answers 404 for a consultation the source does not hold", async () => {
    const run = harness.newRun("portal");
    expect((await lodge(run, lodgingBody("PACK-ITEM-739999"))).status).toBe(404);
  });

  it("answers 400 when the text lacks the simulated-data marking", async () => {
    const run = harness.newRun("portal");
    expect((await lodge(run, lodgingBody(OPEN_CONSULTATION, "A text with no marking."))).status).toBe(400);
    // Three submissions are seeded since F-045 (T035) added 740004 (was two).
    expect((await statusView(run)).counts.submissions).toBe(3);
  });
});

describe("PP-06 one receipt for one Idempotency-Key", () => {
  it("answers the same lodging twice with one receipt and one submission", async () => {
    const run = harness.newRun("portal");
    const key = randomUUID();
    const first = (await lodge(run, lodgingBody(), key)).body as Receipt;
    const again = (await lodge(run, lodgingBody(), key)).body as Receipt;
    expect(again.receiptId).toBe(first.receiptId);
    // Three seeded (F-045's 740004 is the third) plus the one lodging.
    expect((await statusView(run)).counts.submissions).toBe(4);
  });
});

describe("PP-01 who may read a receipt (FR-023)", () => {
  it("gives CON-16's identity a seeded receipt and every other persona 403", async () => {
    const run = harness.newRun("portal");
    const read = await readReceipt(run, SEEDED_RECEIPT);
    expect(read.status).toBe(200);
    expect(read.body).toMatchObject({ receiptId: SEEDED_RECEIPT, status: "under_review", consultationItemId: OPEN_CONSULTATION });

    for (const persona of [SEEDED_LODGER_ID, TEST_PERSONA_ID, FEEDS_SERVICE_PERSONA_ID]) {
      const reply = await harness.call(run, "GET", `/gov/submissions/${SEEDED_RECEIPT}`, run.token(persona));
      expect(reply.status, persona).toBe(403);
      expect(reply.text).not.toContain(SEEDED_RECEIPT);
    }
  });

  it("gives 401 to no token, a made-up token, the control credential and a token of another seed's run", async () => {
    const run = harness.newRun("portal");
    const feedsRun = harness.newRun("feeds");
    const tokens = [undefined, "MOCK-TOKEN-not-issued", run.controlCredential(), feedsRun.token(PORTAL_SERVICE_PERSONA_ID)];
    for (const token of tokens) {
      expect((await harness.call(run, "GET", `/gov/submissions/${SEEDED_RECEIPT}`, token)).status).toBe(401);
    }
  });

  it("answers 404 to a receipt that does not exist", async () => {
    const run = harness.newRun("portal");
    expect((await readReceipt(run, "RCPT-ZZZZZZZZ")).status).toBe(404);
  });
});

describe("PP-07 the test controls move a status forward only", () => {
  it("moves received to under_review to closed and refuses a move back or to the same status with 409", async () => {
    const run = harness.newRun("portal");
    const { receiptId } = (await lodge(run)).body as Receipt;

    expect((await setStatus(run, receiptId, "under_review")).status).toBe(204);
    expect((await setStatus(run, receiptId, "received")).status).toBe(409);
    expect((await setStatus(run, receiptId, "under_review")).status).toBe(409);
    expect((await setStatus(run, receiptId, "closed")).status).toBe(204);
    expect(((await readReceipt(run, receiptId)).body as Receipt).status).toBe("closed");
    expect((await setStatus(run, receiptId, "under_review")).status).toBe(409);
  });

  it("answers 404 to an unknown receipt and 403 to the reading identity and a seeded hub user, even when faulted", async () => {
    const run = harness.newRun("portal");
    expect((await setStatus(run, "RCPT-ZZZZZZZZ", "closed")).status).toBe(404);
    for (const persona of [PORTAL_SERVICE_PERSONA_ID, SEEDED_LODGER_ID]) {
      const reply = await harness.call(run, "PUT", `/gov/submissions/${SEEDED_RECEIPT}/status`, run.token(persona), { body: { status: "closed" } });
      expect(reply.status, persona).toBe(403);
    }
    expect((await harness.call(run, "GET", "/status", run.token(PORTAL_SERVICE_PERSONA_ID))).status).toBe(403);
    harness.setFault(run, "down");
    expect((await setStatus(run, SEEDED_RECEIPT, "closed")).status).toBe(204);
  });
});

describe("PP-09 a malformed request (FR-022)", () => {
  it("answers 400 to a missing or non-UUID-v4 x-request-id or Idempotency-Key", async () => {
    const run = harness.newRun("portal");
    const token = run.token(SEEDED_LODGER_ID);
    const post = (headers: Record<string, string | null>) =>
      harness.call(run, "POST", "/gov/submissions", token, { body: lodgingBody(), headers: { ...withKey(), ...headers } });
    expect((await post({ "x-request-id": null })).status).toBe(400);
    expect((await post({ "x-request-id": "not-a-uuid" })).status).toBe(400);
    expect((await post({ "Idempotency-Key": null })).status).toBe(400);
    expect((await post({ "Idempotency-Key": "not-a-uuid" })).status).toBe(400);
  });

  it("answers 400 to an undeclared body field, a bad consultation id and an undeclared query parameter", async () => {
    const run = harness.newRun("portal");
    expect((await lodge(run, { ...lodgingBody(), extra: "x" })).status).toBe(400);
    expect((await lodge(run, lodgingBody("not-an-item"))).status).toBe(400);
    expect((await harness.call(run, "GET", `/gov/submissions/${SEEDED_RECEIPT}?colour=red`, run.token(PORTAL_SERVICE_PERSONA_ID))).status).toBe(400);
    // The three seeded submissions (F-045's 740004 is the third) and no more.
    expect((await statusView(run)).counts.submissions).toBe(3);
  });

  it("answers 413 to a body over 64 KiB", async () => {
    const run = harness.newRun("portal");
    const tooLarge = JSON.stringify({ ...lodgingBody(), text: `${"x".repeat(70 * 1024)} ${MARKING}` });
    const reply = await harness.call(run, "POST", "/gov/submissions", run.token(SEEDED_LODGER_ID), { rawBody: tooLarge, headers: withKey() });
    expect(reply.status).toBe(413);
  });
});

describe("SIM-MCK-06 reset", () => {
  it("returns the run to its seed and empties the log", async () => {
    const run = harness.newRun("portal");
    await lodge(run);
    expect(harness.manager.reset(run.runId, TEST_PERSONA_ID)).toBe(true);
    // Back to the three seeded submissions (F-045's 740004 is the third).
    expect((await statusView(run)).counts.submissions).toBe(3);
    expect((await statusView(run)).requests).toHaveLength(1);
  });
});

describe("bad_data breaks the contract on purpose (T-CTR-01, SIM-MCK-05)", () => {
  it("answers a lodging with a success status whose body fails the contract, and still records the lodging once", async () => {
    const run = harness.newRun("portal");
    harness.setFault(run, "bad_data");
    const reply = await harness.call(run, "POST", "/gov/submissions", run.token(SEEDED_LODGER_ID), {
      body: lodgingBody(), headers: withKey(), expectContractFailure: true,
    });
    expect(reply.status).toBe(201);
    expect(reply.contractErrors.length).toBeGreaterThan(0);
    // Three seeded receipts (F-045's 740004 is the third) plus the one lodging.
    expect(harness.portalMock.receiptIds(run.runId)).toHaveLength(4);
  });
});

describe("T-SEED-02 a seed of another pack version is refused at run creation (SYN-SEED-04)", () => {
  it("refuses a copy of the portal seed built from another pack version, and accepts the real one", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-portal-seed-"));
    cpSync("data/synthetic/seeds/sys-023.json", join(folder, "sys-023.json"));
    expect(loadMockSeed("sys-023", { seedsFolder: folder }).seedName).toBe("sys-023");

    const changed = JSON.parse(readFileSync(join(folder, "sys-023.json"), "utf8")) as { packVersion: string };
    changed.packVersion = "0.0.1";
    writeFileSync(join(folder, "sys-023.json"), JSON.stringify(changed));
    expect(() => loadMockSeed("sys-023", { seedsFolder: folder })).toThrow(/pack version/);
  });
});
