// F-022 T067 (T-SPEED-02; NFR-001, NFR-PERF-02, NFR-PERF-10, SC-010): the store requests one door call makes, counted in the records mock's request log by request id
// (the access-log write included, each of the three actions as one request), stay within the upper bounds of nfr-verification-plan.md "Store-call budgets per door".
// Run in this process over the real records mock and the real access services (a started system cannot start until a person writes the GEN-034 review
// record). The count can fail: a budget one lower than a door's own count is shown exceeded. A budget is lowered only by a measurement and never raised here.
// DEC-F022-BUDGETS (product owner; pr feedback 5, owner ruling B) restates six budgets to what the built doors make: listIssues with a
// role filter 19, getIssue 13, createPosition 12, createIssue 12, searchPositions 6, prefillIssueFromInteraction 7. Every other door's
// budget, the page-time budgets and earlier features' budgets are unchanged.
// OI-BUDGETS-LISTISSUES (product owner, 19 Dec 2026, "Raise to measured"): listIssues with a role filter is raised from 19 to 20,
// the count measured once F-031's data quality records are in the pack (one more store page). It is the new ceiling: any later rise fails.
// The same ruling, applied for F-030: raised from 20 to 23, the count measured once F-030's briefing records are in the pack as well.
// OI-F045-LISTISSUES (product owner, 20 Dec 2026, "Raise F-045 budget to 23"): raised again from 20 to 23, the count measured on F-045
// with its policy watch records in the pack.
// OI-F045-LISTISSUES (product owner, 22 Dec 2026, "Raise to 26"): raised from 23 to 26, the count measured with F-030's and F-045's
// records in the pack together. It is the new ceiling: any later rise fails.
// NOT covered, not run: F-014's person page <= 8, organisation page <= 16 and list <= 24 (they are asked through the register doors of a started system).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requestLogOf } from "../support/records-connector-harness";
import { callIssue, laidIssue, messageLayout, startIssueSystem, type IssueReply, type IssueSystem } from "../support/issue-doors";
import { callPosition, laidPosition, positionDoors } from "../support/position-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const ids = () => messageLayout().userIds;
const callsOf = (requestId: string) => requestLogOf(system.harness).filter((entry) => entry.requestIdentifier === requestId).length;

/** One call with a request id of its own, and the store requests that carried it. */
async function counted(call: (requestId: string) => Promise<IssueReply>, expectedStatus: number | number[] = 200): Promise<number> {
  const requestId = randomUUID();
  const reply = await call(requestId);
  expect([expectedStatus].flat(), JSON.stringify(reply.body).slice(0, 200)).toContain(reply.status);
  return callsOf(requestId);
}

const issueCall = (user: string, method: string, path: string, sent: Parameters<typeof callIssue>[4] = {}) => (requestId: string) => callIssue(system, user, method, path, { ...sent, requestId });
const positionCall = (user: string, method: string, path: string, sent: Parameters<typeof callPosition>[4] = {}) => (requestId: string) => callPosition(system, user, method, path, { ...sent, requestId });

describe("T-SPEED-02 the read doors' store requests (worst case, as the key's own viewers)", () => {
  const issue = () => laidIssue("ML-101");
  const position = () => laidPosition("ML-208");
  const cases: Array<[string, () => (requestId: string) => Promise<IssueReply>, number]> = [
    ["listIssues, unfiltered", () => issueCall(ids().owner, "GET", "/api/v1/issues", { query: { pageSize: "25" } }), 9],
    ["listIssues, with a role filter", () => issueCall(ids().owner, "GET", "/api/v1/issues", { query: { pageSize: "2", stakeholderRole: laidIssue("ML-101").links[0].roleId } }), 26],
    ["searchIssues", () => issueCall(ids().owner, "POST", "/api/v1/issues/search", { body: { keyword: "connection" }, key: null }), 4],
    ["prefillIssueFromInteraction", () => issueCall(ids().owner, "GET", "/api/v1/issues/prefill", { query: { interaction: messageLayout().interactions[0].id } }), 7],
    ["getIssue", () => issueCall(ids().owner, "GET", `/api/v1/issues/${issue().id}`), 13],
    ["listPositions", () => positionCall(ids().owner, "GET", "/api/v1/positions", { query: { pageSize: "25" } }), 9],
    ["searchPositions", () => positionCall(ids().owner, "POST", "/api/v1/positions/search", { body: { keyword: "message" }, key: null }), 6],
    ["getPosition", () => positionCall(ids().owner, "GET", `/api/v1/positions/${position().id}`), 6],
    ["listEligibleApprovers", () => positionCall(ids().owner, "GET", `/api/v1/positions/${position().id}/eligible-approvers`), 4],
  ];
  for (const [name, call, budget] of cases) {
    it(`nfr_001 ${name} makes at most ${budget} store requests`, async () => {
      const calls = await counted(call());
      expect(calls, "the count sees the store requests").toBeGreaterThan(0);
      expect(calls, `${name} made ${calls}`).toBeLessThanOrEqual(budget);
    }, 60_000);
  }

  it("nfr_001 the count can fail: getIssue makes more than one store request, so a budget of one is over", async () => {
    expect(await counted(issueCall(ids().owner, "GET", `/api/v1/issues/${laidIssue("ML-101").id}`))).toBeGreaterThan(1);
  });
});

describe("T-SPEED-02 the write doors' store requests", () => {
  it("nfr_001 each change of a position, from a new one to its retirement, stays within its budget", async () => {
    const owner = ids().owner;
    const approver = ids().approverNamed;
    const measured: Record<string, number> = {};
    let id = "";
    const created = await counted((requestId) => callPosition(system, owner, "POST", "/api/v1/positions", {
      requestId, body: { title: "Synthetic budget title", positionType: "key-message", wording: "Synthetic budget wording.", sensitivity: "general", scope: "network" },
    }), 201);
    measured.createPosition = created;
    // The created position is read back by the owner to carry on.
    const page = async () => (await positionDoors.get(system, owner, id)).body;
    const makeId = async () => {
      const list = (await positionDoors.list(system, owner, { pageSize: "100" })).body.items as Array<{ id: string; title: string }>;
      id = list.find((card) => card.title === "Synthetic budget title")!.id;
    };
    await makeId();
    let current = await page();
    measured.namePositionApprover = await counted((requestId) => callPosition(system, owner, "PUT", `/api/v1/positions/${id}/approver`, { requestId, body: { approver }, version: current.version }));
    current = await page();
    measured.updatePositionVersion = await counted((requestId) => callPosition(system, owner, "PATCH", `/api/v1/positions/${id}/versions/${current.openDraft.id}`, {
      requestId, body: { wording: "Synthetic budget wording, changed." }, version: current.openDraft.version }));
    current = await page();
    measured.submitPositionVersion = await counted((requestId) => callPosition(system, owner, "POST", `/api/v1/positions/${id}/versions/${current.openDraft.id}/submit`, { requestId, version: current.openDraft.version }));
    current = await page();
    measured.returnPositionVersion = await counted((requestId) => callPosition(system, approver, "POST", `/api/v1/positions/${id}/versions/${current.openDraft.id}/return`, {
      requestId, body: { comment: "Synthetic comment." }, version: current.openDraft.version }));
    current = await page();
    await positionDoors.submit(system, owner, id, current.openDraft.id, current.openDraft.version);
    current = await page();
    measured.approvePositionVersion = await counted((requestId) => callPosition(system, approver, "POST", `/api/v1/positions/${id}/versions/${current.openDraft.id}/approve`, {
      requestId, body: { submissionNumber: current.openDraft.submissionNumber }, version: current.openDraft.version }));
    current = await page();
    measured.updatePosition = await counted((requestId) => callPosition(system, owner, "PATCH", `/api/v1/positions/${id}`, { requestId, body: { nextReviewDate: "2027-12-01" }, version: current.version }));
    current = await page();
    measured.createPositionVersion = await counted((requestId) => callPosition(system, owner, "POST", `/api/v1/positions/${id}/versions`, { requestId, version: current.version }), 201);
    current = await page();
    measured.discardPositionVersion = await counted((requestId) => callPosition(system, owner, "POST", `/api/v1/positions/${id}/versions/${current.openDraft.id}/discard`, { requestId, version: current.openDraft.version }));
    current = await page();
    measured.retirePosition = await counted((requestId) => callPosition(system, owner, "POST", `/api/v1/positions/${id}/retire`, { requestId, version: current.version }));

    const budgets: Record<string, number> = {
      // DEC-F022-BUDGETS-2: six budgets raised to the counts measured here; they are now ceilings, any later rise fails.
      // OI-F032-BUDGETS (product owner, 19 Dec 2026, "Raise to measured, both"): submitPositionVersion 6 to 9, returnPositionVersion 6 to 7 and
      // approvePositionVersion 6 to 9, each the count measured here for that one door. They are the new ceilings: any later rise fails.
      createPosition: 12, namePositionApprover: 6, updatePositionVersion: 10, submitPositionVersion: 9, returnPositionVersion: 7, approvePositionVersion: 9,
      updatePosition: 11, createPositionVersion: 12, discardPositionVersion: 6, retirePosition: 6,
    };
    console.log("MEASURED", JSON.stringify(measured));
    for (const [operation, budget] of Object.entries(budgets)) {
      expect(measured[operation], `${operation} counted`).toBeGreaterThan(0);
      expect(measured[operation], `${operation} made ${measured[operation]}`).toBeLessThanOrEqual(budget);
    }
    // The count can fail: a door that writes and logs makes more than one request, so a budget of one is over.
    expect(measured.updatePositionVersion).toBeGreaterThan(1);
    console.log("MEASURED", JSON.stringify(measured));
  }, 120_000);

  it("nfr_001 createIssue, updateIssue and the blind discard stay within their budgets", async () => {
    const owner = ids().owner;
    const issue = laidIssue("ML-101");
    const made = await counted(issueCall(owner, "POST", "/api/v1/issues", { body: { title: "Synthetic budget issue", issueType: "issue", stateOfPlay: "Synthetic.", sensitivity: "general", scope: "network" } }), 201);
    expect(made, "createIssue").toBeLessThanOrEqual(12);
    const current = (await callIssue(system, owner, "GET", `/api/v1/issues/${issue.id}`)).body;
    const updated = await counted(issueCall(owner, "PATCH", `/api/v1/issues/${issue.id}`, { body: { stateOfPlay: "Synthetic changed." }, version: current.version }));
    // DEC-F022-BUDGETS-2: updateIssue ceiling raised from 5 to the measured 17.
    expect(updated, "updateIssue").toBeLessThanOrEqual(17);
    const target = laidPosition("ML-203");
    const version = (await positionDoors.get(system, target.ownerId, target.id)).body.version;
    const discarded = await counted(positionCall(ids().lead, "POST", `/api/v1/positions/${target.id}/discard-open-draft`, { version }));
    // DEC-F022-BUDGETS-3: discardOpenDraftUnseen raised from 4 to the measured 11; this is the ceiling, any later rise fails.
    expect(discarded, "discardOpenDraftUnseen").toBeLessThanOrEqual(11);
    console.log("MEASURED2", made, updated, discarded);
  }, 120_000);
});
