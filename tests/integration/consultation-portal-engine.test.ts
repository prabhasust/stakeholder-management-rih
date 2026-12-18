// T057 (FR-021, US3-6; T-ENG-03): the engine plays a `user.action` `lodge-submission` into the portal mock. The step is
// `played` for the mapped cast person (`sim.engager01`), CON-16 reads the new receipt with the credential the engine
// granted on that run, a person outside the mapping and a test persona acting are refused, the granted credential is in
// no run log or report, and another run's credential does not see the receipt.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ScenarioRun } from "../../mocks/scenario-engine/run-controller";
import { portalSeed } from "../helpers/public-sources-data";
import { grantFor, playEveryStep, portalContext, startEngineSources, valueOf, type EngineSources } from "../helpers/public-sources-engine";

let sources: EngineSources;
beforeAll(async () => { sources = await startEngineSources(); });
afterAll(async () => { await sources.close(); });

const LODGER_PERSONA = "MOCK-PERSON-002";
const SEEDED_RECEIPTS = portalSeed().records.map((record) => record.mockSeedForm.receiptId).filter(Boolean);

/** The receipt identifiers the run's portal holds beyond the seeded ones: what the engine's lodging made. */
function lodgedReceiptIds(runId: string): string[] {
  return sources.portalMock.receiptIds(runId).filter((receiptId) => !SEEDED_RECEIPTS.includes(receiptId));
}

async function playLodging(): Promise<ScenarioRun> {
  const run = await sources.start("lodge-submission");
  await playEveryStep(run);
  return run;
}

describe("FR-021 a mapped cast person lodges through the engine and CON-16 reads the receipt (T-ENG-03)", () => {
  it("fr_021 the step is played for sim.engager01 and the receipt is read with the engine's grant", async () => {
    const run = await playLodging();

    expect(run.log()[0]).toMatchObject({ outcome: "played", eventType: "user.action", action: "lodge-submission", personIds: ["PERSON-002"], itemIds: ["PACK-ITEM-740003"] });
    const grant = grantFor(run, "SYS-023");
    const [receiptId] = lodgedReceiptIds(grant.runId);
    expect(receiptId).toMatch(/^RCPT-[0-9A-F]{8}$/);
    const receipt = valueOf(await sources.portalReader(grant).readSubmissionReceipt(portalContext, receiptId));
    expect(receipt).toMatchObject({ receiptId, status: "received", consultationItemId: "PACK-ITEM-730001" });
    expect(Date.parse(receipt.lodgedAt)).toBe(Date.parse(run.log()[0].simulatedTime));
  });

  it("fr_021 the lodging is one entry of the portal's log, with origin scenario_engine, and the log holds no receipt identifier", async () => {
    const run = await playLodging();
    const grant = grantFor(run, "SYS-023");

    const log = sources.portalMock.requestLog(grant.runId);

    expect(log.filter((entry) => entry.origin === "scenario_engine").map((entry) => [entry.path, entry.status])).toEqual([["intake:user.action", 202]]);
    expect(lodgedReceiptIds(grant.runId)).toHaveLength(1);
    expect(JSON.stringify(log)).not.toContain("RCPT-");
  });
});

describe("FR-021 anyone outside the explicit mapping is refused and nothing is lodged (T-ENG-03)", () => {
  it("fr_021 a cast person with no mapped hub user is target-refused", async () => {
    const run = await sources.start("lodge-by-unmapped-person");
    await playEveryStep(run);

    expect(run.log()[0]).toMatchObject({ outcome: "target-refused", reason: "person-not-mapped" });
    expect(lodgedReceiptIds(grantFor(run, "SYS-023").runId)).toEqual([]);
  });

  it("fr_021 MOCK-TEST-PERSONA acting as the mapped person is refused: the run's persona must be the person's own", async () => {
    const { env } = sources.simulation;
    const testRun = env.manager.create("MOCK-TEST-PERSONA", "sys-023");

    const reply = await fetch(`${env.mockControlUrl}/v1/mock-runs/${testRun.runId}/engine-events`, {
      method: "POST",
      headers: { authorization: `Bearer ${testRun.credential.credential}`, "content-type": "application/json" },
      body: JSON.stringify({
        requestIdentifier: "7a2d3c9f-4e5b-4c6d-9eaf-1b2c3d4e5f60", scenarioRunId: "0123456789abcdef0123456789abcdef", stepIndex: 1,
        eventType: "user.action", action: "lodge-submission", simulatedTime: "2026-12-08T10:00:00+11:00",
        people: [{ role: "user", personId: "PERSON-002", address: "sim.engager01@evo-sim.example" }],
        items: [{
          itemId: "PACK-ITEM-740003", dataClass: "general", scope: "network", sensitivity: "general", simulatedMarking: true,
          content: { title: "SIMULATED DATA" },
        }],
      }),
    });

    expect(reply.status).toBe(422);
    expect(await reply.json()).toMatchObject({ category: "event_refused", reason: "persona-mismatch" });
    expect(lodgedReceiptIds(testRun.runId)).toEqual([]);
  });

  it("fr_021 the mapped person's own run is made for that person's persona, not the engine's", async () => {
    const run = await playLodging();

    expect(run.mockRuns().get(`SYS-023|${LODGER_PERSONA}`)).toBeDefined();
    expect(run.mockRuns().get("SYS-023")).toBeUndefined();
  });
});

describe("FR-021 the granted credential stays inside one run (T-ENG-03, ADR-F037-05)", () => {
  it("fr_021 the credential is in no run log, report, status, request log or output file", async () => {
    const run = await playLodging();
    const grant = grantFor(run, "SYS-023");
    const { env } = sources.simulation;

    const everythingRecorded = JSON.stringify([
      run.log(), run.report(), run.status(), env.manager.status(grant.runId), sources.portalMock.requestLog(grant.runId),
      readdirSync(env.outputFolder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => readFileSync(join(entry.parentPath, entry.name), "utf8")),
    ]);

    expect(grant.credential).toMatch(/^MOCK-TOKEN-/);
    expect(everythingRecorded).not.toContain(grant.credential);
    expect(everythingRecorded.length).toBeGreaterThan(200);
  });

  it("fr_021 another run's credential does not see the receipt of this run", async () => {
    const first = await playLodging();
    const second = await playLodging();
    const [receiptOfFirst] = lodgedReceiptIds(grantFor(first, "SYS-023").runId);

    const result = await sources.portalReader(grantFor(second, "SYS-023")).readSubmissionReceipt(portalContext, receiptOfFirst);

    expect(result.status).toBe("failure");
    if (result.status === "failure") expect(result.error.category).toBe("not_found");
  });
});
