// F-045 T098 (T-SHOW-01; FR-017, SC-006, US1-5, US2-1, US2-2, US3-1): showcase step 14, "a consultation opens", in a started system.
//   1. The engine plays `tests/scenarios/f045/showcase-step-14.yaml`: `policy.publish` of PACK-ITEM-730003, then a `tick` of `policy-watch-read`.
//      The tick reaches the job registered by `startSystem()` (read from the start's own report); a run that finds it unregistered fails here.
//   2. The consultation is listed Open with the closing date the step gave.
//   3. A Q4 user accepts the suggested issue; the issue is then linked to the item.
//   4. A receipt lodged by hand at the portal is recorded on the item, and its status is shown.
//   5. No credential the engine run or the started system holds appears in any reply or in the run log.
// The same steps by hand are quickstart scenario 6. Synthetic data only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { playScenarioById, type ScenarioRun } from "../../mocks/scenario-engine/run-controller";
import { PORTAL_SERVICE_PERSONA_ID } from "../../mocks/shared/persona";
import { callBackend } from "../helpers/record-doors";
import { instantClock } from "../helpers/simulation-harness";
import { SEEDED_LODGER_ID } from "../helpers/public-sources-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

/** The consultation the engine's `policy.publish` step opens, and the B4 consultation the answer key links to the suggested issue in step 14. */
const CONSULTATION = "PACK-ITEM-730003";
const B4_CONSULTATION = "PACK-ITEM-730001";
const BASE = "/api/v1/policy-watch";
let closesAt = 0;

let system: StartedSystem;
let run: ScenarioRun;
let itemId = "";
let b4Id = "";
const repliesSeen: string[] = [];

beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
}, 240_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const stewardWhoMayAct = () => {
  const key = JSON.parse(readFileSync("data/synthetic/answer-key/policy-watch-answer-key.json", "utf8")) as { entries: Array<{ users: Array<{ hubUserId: string; mayAct?: boolean }> }> };
  return key.entries[0].users.find((user) => user.mayAct)!.hubUserId;
};
const asUser = async (user: string, method: string, path: string, body?: unknown) => {
  const reply = await callBackend(system, await system.tokenFor(user), method, `${BASE}${path}`, { body, headers: { "idempotency-key": randomUUID() } });
  repliesSeen.push(reply.text);
  return reply;
};

describe("T-SHOW-01 showcase step 14 (fr_017, sc_006)", () => {
  it("fr_017 the start reports the watch read as registered, so the tick can reach it", () => {
    expect(system.background.policyWatch).toBe("registered");
  });

  it("us1_5 the engine plays the two steps, and the consultation is stored Open with the step's closing date", async () => {
    // The week after the started system's own "now": the feeds seed is dated from that now, and the watch read refuses an item published after the clock
    // it reads by, so every step has to be later than the seed's dates. (A week named in the file is the week `today` falls in.)
    const nextWeek = new Date(system.simulationNow.getTime() + 7 * 24 * 60 * 60 * 1000);
    run = (await playScenarioById(system.simulation.environment, "f045/showcase-step-14", { targetProfile: "local", timingMode: "step", clock: instantClock(), today: nextWeek })).run;
    await run.trigger();
    await run.trigger();
    await system.background.policyWatchRuns?.settled();
    // The tick moved the hub clock forward, and the membership record the doors check is measured on it: one pick-up makes it fresh again.
    await system.runDirectoryPickup();
    expect(run.log().map((entry) => entry.outcome)).toEqual(["played", "played"]);
    // The step's "Wed 17:00" is two days after the publish step's own date, at the same offset.
    const published = run.log()[0].simulatedTime;
    const wednesday = new Date(`${published.slice(0, 10)}T00:00:00Z`);
    wednesday.setUTCDate(wednesday.getUTCDate() + 2);
    closesAt = Date.parse(`${wednesday.toISOString().slice(0, 10)}T17:00:00${published.slice(-6)}`);
    const row = system.records.readRows("srih_watchitems").find((candidate) => candidate.srih_sourceitemid === CONSULTATION);
    expect(row, "the tick stored the consultation").toBeDefined();
    itemId = String(row!.srih_watchitemid);
    b4Id = String(system.records.readRows("srih_watchitems").find((candidate) => candidate.srih_sourceitemid === B4_CONSULTATION)!.srih_watchitemid);
    expect(Date.parse(String(row!.srih_closesat))).toBe(closesAt);
  }, 120_000);

  it("us1_5 a Q4 user's list shows it as an open consultation with that closing date", async () => {
    const reply = await asUser(stewardWhoMayAct(), "GET", "/items?pageSize=50");
    expect(reply.status).toBe(200);
    const listed = (reply.body as { items: Array<{ id: string; consultationStatus?: string; closesAt?: string }> }).items.find((item) => item.id === itemId);
    expect(listed).toMatchObject({ consultationStatus: "open" });
    expect(Date.parse(String(listed!.closesAt))).toBe(closesAt);
  });

  it("us2_2 the suggested issue is shown, accepting it links it, and the page then lists the link", async () => {
    const user = stewardWhoMayAct();
    const before = (await asUser(user, "GET", `/items/${b4Id}`)).body as { suggestions: { issues: Array<{ issueId: string }> } };
    expect(before.suggestions.issues.length, "an issue is suggested for the B4 consultation").toBeGreaterThan(0);
    const issueId = before.suggestions.issues[0].issueId;

    const decided = await asUser(user, "POST", `/items/${b4Id}/decisions`, { targetKind: "issue", targetId: issueId, outcome: "accept" });
    expect(decided.status, decided.text).toBe(200);
    const after = decided.body as { links: Array<{ issue?: { issueId: string }; linkSource: string }>; suggestions: { issues: Array<{ issueId: string }> } };
    expect(after.links.find((link) => link.issue?.issueId === issueId)).toMatchObject({ linkSource: "suggestion" });
    expect(after.suggestions.issues.map((issue) => issue.issueId)).not.toContain(issueId);
  }, 60_000);

  it("us3_1 a receipt lodged by hand at the portal is recorded on the item and its status is shown", async () => {
    const manager = system.simulation.environment.manager;
    const portalRun = manager.runIds().map((id) => manager.getRun(id)!).find((candidate) => candidate.personaId === PORTAL_SERVICE_PERSONA_ID);
    expect(portalRun, "the started system's portal run").toBeDefined();
    const lodger = manager.issueCredential(portalRun!.runId, SEEDED_LODGER_ID)!.credential;
    const lodged = await fetch(`${system.addresses["consultation-portal-mock"]}/gov/submissions`, {
      method: "POST",
      headers: { authorization: `Bearer ${lodger}`, "content-type": "application/json", "idempotency-key": randomUUID(), "x-request-id": randomUUID() },
      body: JSON.stringify({ consultationItemId: B4_CONSULTATION, text: "We ask for a longer reply period. SIMULATED DATA – NOT A REAL COMMUNICATION" }),
    });
    expect(lodged.status).toBe(201);
    const { receiptId } = (await lodged.json()) as { receiptId: string };

    const recorded = await asUser(stewardWhoMayAct(), "POST", `/items/${b4Id}/receipts`, { receiptId });
    expect(recorded.status, recorded.text).toBe(200);
    const shown = (recorded.body as { receipts: Array<{ receiptId: string; status: string; receiptCheck: string }> }).receipts;
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({ receiptId, status: "received", receiptCheck: "fresh" });
  }, 60_000);

  it("nfr_sec_a07 no credential of the engine run or the started system is in a reply or in the run log", () => {
    const secrets = [...run.connectorAccess().map((grant) => grant.credential), system.controlCredential, system.mockRunCredential(system.records.runId)];
    const everything = JSON.stringify(run.log()) + repliesSeen.join("\n");
    expect(secrets.length).toBeGreaterThan(0);
    for (const secret of secrets) expect(everything.includes(secret), "a credential is shown").toBe(false);
  });
});
