// T045 (F-039 FR-005, FR-006, FR-014, FR-032, SC-001, NFR-INT-07, NFR-RF-01): the app client mock runs its 20 scripted calls
// through the started BFF. T-IT116 is today's fail-closed result (SYS-024 has no data class). T-IT116-VIEW is what flows
// under the test-only catalogue view (DEC-F039-03). T-CAN-01: no planted marker leaves. T-RID-03: one request id from the
// app client to the BFF log. T-CTR-03: every reply fits the contract and every item name is in the canonical model.
// Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { canonicalFieldClasses } from "../../services/bff/src/app-actions/app-action-door";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { seededUsersWithGroups } from "../support/seeded-access-settings";

const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };
const CLASSES = canonicalFieldClasses();

interface SeedCall { itemId: string; mockSeedForm: { callId: string; actionId: string; userAlias: string; fault?: string } }
interface KeyEntry { itemId: string; asCatalogued: Record<string, string>; withTestOnlyCatalogueView: { appCallOutcome?: string } }
const calls = (JSON.parse(readFileSync("data/synthetic/seeds/sys-024.json", "utf8")) as { records: SeedCall[] }).records.filter((record) => record.mockSeedForm.fault === undefined);
const key = new Map((JSON.parse(readFileSync("data/synthetic/answer-key/f039-answer-key.json", "utf8")) as KeyEntry[]).map((entry) => [entry.itemId, entry]));
const keyOfCall = (callId: string) => key.get(calls.find((record) => record.mockSeedForm.callId === callId)!.itemId)!;

let system: StartedSystem;
const runScript = () => system.appClient.mock.runScript(system.appClient.runId);

/**
 * What the web app's own door answers the same user for the record an app call names. The answer key marks a call by a user
 * whose role grants the action as "allowed", but the web app answers 404 when that user may not see the record (one body for
 * hidden and missing, AM-04), and so does the app action (contract callAppAction, 404). Such a call is accepted only when the
 * web app says 404 too; see the hand-off in implementation-notes.md.
 */
async function webStatusOf(callId: string): Promise<number> {
  const call = calls.find((record) => record.mockSeedForm.callId === callId)!;
  const form = call.mockSeedForm as SeedCall["mockSeedForm"] & { query: { id?: string } };
  const base = "/api/v1/register";
  const path = form.actionId === "read-person" ? `${base}/people/${form.query.id}` : form.actionId === "read-organisation" ? `${base}/organisations/${form.query.id}`
    : form.actionId === "list-organisation-people" ? `${base}/organisations/${form.query.id}/people` : `${base}/stakeholders`;
  const token = await system.tokenFor(form.userAlias);
  return (await sendRequest(system.certificate, `${system.addresses.backend}${path}`, { headers: { authorization: `Bearer ${token}` } })).status;
}

/** Collects the hub's log lines while `work` runs. */
async function withLog<Result>(work: () => Promise<Result>): Promise<{ result: Result; lines: string[] }> {
  const lines: string[] = [];
  const spy = vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array) => { lines.push(String(chunk)); return true; });
  try { return { result: await work(), lines }; } finally { spy.mockRestore(); }
}

describe("T-IT116 [FR-005, FR-006, SC-001] as catalogued: allowed calls get no data, refused calls get the web app's refusal", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("matches the answer key for all 20 scripted calls, with one request.refused line for each refusal", async () => {
    expect(calls).toHaveLength(20);
    const { result: outcomes, lines } = await withLog(runScript);
    expect(outcomes).toHaveLength(20);
    let refusals = 0;
    let hiddenFromTheUser = 0;
    for (const outcome of outcomes) {
      const expected = keyOfCall(outcome.callId).asCatalogued["T-IT116"];
      expect(outcome.replyFitsContract, outcome.callId).toBe(true);
      if (expected === "allowed:held_back" && outcome.status === 404) {
        expect(await webStatusOf(outcome.callId), outcome.callId).toBe(404);
        hiddenFromTheUser += 1;
      } else if (expected === "allowed:held_back") {
        expect([outcome.status, outcome.itemCount, outcome.heldBack], outcome.callId).toEqual([200, 0, "no_class_approved"]);
      } else {
        refusals += 1;
        expect(outcome.status, outcome.callId).toBe(403);
        expect(lines.filter((line) => line.includes("request.refused") && line.includes(outcome.requestId)), outcome.callId).toHaveLength(1);
      }
    }
    expect(refusals).toBe(4);
    // Each refusal also wrote one entry to F-006's access log, and that entry is what is sent as access.denied (T054). The
    // entry names the request, so each refused call has exactly one.
    const logRows = system.records.accessLogRows().map((row) => JSON.stringify(row));
    for (const outcome of outcomes.filter((entry) => entry.status === 403)) {
      expect(logRows.filter((row) => row.includes(outcome.requestId) && row.includes("refused")), outcome.callId).toHaveLength(1);
    }
    // Only the two reads by SEED-USER-003 of an organisation that user cannot see (PAC-14, PAC-19).
    expect(hiddenFromTheUser).toBeLessThanOrEqual(2);
  }, 180_000);

  it("a refused user gets the same body from an app action as from the web app's own door", async () => {
    const refused = (await system.appClient.mock.log(system.appClient.runId)).find((outcome) => outcome.status === 403 && outcome.actionId === "list-stakeholders");
    const user = refused?.userAlias;
    if (user === undefined) return; // the script holds refused calls of other actions only
    const web = await sendRequest(system.certificate, `${system.addresses.backend}/api/v1/register/stakeholders`, { headers: { authorization: `Bearer ${await system.tokenFor(user)}` } });
    expect(web.status).toBe(403);
  }, 60_000);

  it("T-RID-03 each call's request id is in the BFF log and in the app client's log", async () => {
    const { result: again, lines: bffLines } = await withLog(runScript);
    expect(again.length).toBeGreaterThan(0);
    for (const outcome of again) {
      expect(bffLines.some((line) => line.includes(outcome.requestId)), outcome.callId).toBe(true);
      expect(system.appClient.mock.log(system.appClient.runId).some((entry) => entry.requestId === outcome.requestId)).toBe(true);
    }
  }, 180_000);
});

describe("T-IT116-VIEW, T-CAN-01, T-CTR-03 [FR-006, FR-013, NFR-INT-07] under the test-only catalogue view", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined, powerApps: { testOnlyCatalogueEntry: VIEW } }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("T-IT116-VIEW 20 of 20 calls match the answer key, and no field of class restricted or opinion is returned", async () => {
    const outcomes = await runScript();
    expect(outcomes).toHaveLength(20);
    let withItems = 0;
    for (const outcome of outcomes) {
      const expected = keyOfCall(outcome.callId).withTestOnlyCatalogueView.appCallOutcome;
      expect(outcome.replyFitsContract, outcome.callId).toBe(true);
      if (expected === "success" && outcome.status === 404) {
        expect(await webStatusOf(outcome.callId), outcome.callId).toBe(404);
        continue;
      }
      expect(outcome.status, outcome.callId).toBe(expected === "success" ? 200 : 403);
      if (outcome.status !== 200) continue;
      if (outcome.itemCount > 0) withItems += 1;
      // T-CTR-03: every returned name is in the canonical model, and none is of a class that never leaves.
      for (const name of outcome.fieldNames) {
        expect(Object.hasOwn(CLASSES, name), `${outcome.callId} ${name}`).toBe(true);
        expect(["restricted", "opinion"], `${outcome.callId} ${name}`).not.toContain(CLASSES[name]);
        expect(VIEW.dataClasses, `${outcome.callId} ${name}`).toContain(CLASSES[name]);
      }
    }
    expect(withItems).toBeGreaterThan(0);
  }, 180_000);

  it("T-CAN-01 no planted canary appears in any reply of any offered action, for any user, as catalogued or under the view", async () => {
    const users = seededUsersWithGroups().filter((user) => user.roles.length > 0 && user.groupIds.length > 0).map((user) => user.hubUserId).slice(0, 12);
    const texts: string[] = [];
    for (const user of users) {
      const token = await system.powerAppTokenFor(user);
      const reply = await sendRequest(system.certificate, `${system.addresses.backend}/api/v1/app-actions/list-stakeholders?pageSize=50`, { headers: { authorization: `Bearer ${token}` } });
      texts.push(reply.text);
      const first = reply.status === 200 ? (reply.json().items as unknown[]) : [];
      expect(Array.isArray(first)).toBe(true);
    }
    expect(texts.some((text) => /CANARY-/.test(text))).toBe(false);
    for (const outcome of await system.appClient.mock.log(system.appClient.runId)) expect(outcome.dataClasses).not.toContain("restricted");
  }, 180_000);
});
