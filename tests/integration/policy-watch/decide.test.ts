// F-045 T054 (T-SUG-02, T-SUG-03; FR-007, FR-008, FR-014, FS-DM-01, FS-DM-04, FS-ACC-08, US2-2, US2-3): `decideSuggestion` as the Q4 users.
//   - T-SUG-02  accept a person with one Stakeholder-side role makes the link and an audited decision with the user as who; no role is 400 `role`;
//               a client-side role is 409 `role_side_mismatch`; accept an issue links it (the door asks F-006 `edit` on the issue).
//   - T-SUG-03  reject makes no link and remembers the decision; the pair is not shown to another allowed user nor after a later watch read.
//   - A body that carries `decidedBy` (or any property the contract does not list) is 400 naming it: who decided is never taken from the body.
// Each case uses its own person or issue of the pack, so a decision made by one does not change what another expects.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hubIdOfPackItem, packItemOfHubId, seededRoleIds } from "../../helpers/policy-watch-pack-ids";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

let bench: JobBench;
let ITEM: string;

interface KeyUser { hubUserId: string; mayAct?: boolean }
interface View {
  suggestions: { people: Array<{ personId: string }>; issues: Array<{ issueId: string }> };
  links: Array<{ linkId: string; linkSource: string; roleName?: string; person?: { personId: string }; issue?: { issueId: string } }>;
}

beforeAll(async () => {
  bench = await startJobBench();
  expect((await bench.runOnce()).outcome).toBe("succeeded");
  const mock = bench.harness.records.running;
  ITEM = String(mock.mock.readRows(mock.run.runId, "srih_watchitems").find((row) => row.srih_sourceitemid === "PACK-ITEM-720001")!.srih_watchitemid);
});
afterAll(async () => { await bench?.close(); });

const keyUsers = () => bench.harness.answerKey().entries[0].users as KeyUser[];
const LEAD = () => keyUsers().find((user) => user.mayAct)!.hubUserId;
const STEWARD = () => keyUsers().filter((user) => user.mayAct)[1].hubUserId;
const READ_ONLY = () => keyUsers().find((user) => !user.mayAct)!.hubUserId;
const STAKEHOLDER_ROLE = () => seededRoleIds("stakeholder")[0];
const CLIENT_ROLE = () => seededRoleIds("client")[0];

const rows = (entitySet: string) => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, entitySet);
const rowsMadeFor = (entitySet: string) => rows(entitySet).filter((row) => String(row._srih_watchitem_value ?? row._srih_artefact_value).toLowerCase() === ITEM.toLowerCase());
const decide = (user: string, body: unknown, key: string = randomUUID()) =>
  bench.harness.callDoor(user, "POST", `/items/${ITEM}/decisions`, { body, headers: { idempotencyKey: key } });
const view = async (user: string) => (await bench.harness.callDoor(user, "GET", `/items/${ITEM}`)).body as View;
const logOf = (requestId: string) => rows("srih_accesslogentries").filter((row) => row.srih_requestid === requestId);

describe("T-SUG-02 accept (fr_007, fr_008, fr_014, US2-2, FS-DM-01, FS-DM-04)", () => {
  it("fr_007 accepting a person with one Stakeholder-side role makes the link and a decision, audited with the user as who", async () => {
    const person = hubIdOfPackItem("PACK-PER-3001");
    const linksBefore = rowsMadeFor("srih_links").length;
    const reply = await decide(LEAD(), { targetKind: "person", targetId: person, outcome: "accept", role: STAKEHOLDER_ROLE() });
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    const after = reply.body as View;
    expect(after.suggestions.people.map((entry) => entry.personId)).not.toContain(person);
    expect(after.links.find((link) => link.person?.personId === person)).toMatchObject({ linkSource: "suggestion" });
    expect(after.links.find((link) => link.person?.personId === person)!.roleName).toBeTruthy();

    expect(rowsMadeFor("srih_links")).toHaveLength(linksBefore + 1);
    const link = rowsMadeFor("srih_links").find((row) => String(row._srih_person_value).toLowerCase() === person.toLowerCase())!;
    expect(String(link._srih_role_value).toLowerCase()).toBe(STAKEHOLDER_ROLE().toLowerCase());
    const decision = rowsMadeFor("srih_watchdecisions").find((row) => String(row.srih_target).toLowerCase() === person.toLowerCase())!;
    expect(decision).toMatchObject({ srih_targetkind: "person", srih_outcome: "accepted" });
    expect(String(decision._srih_decidedby_value).toLowerCase()).toBe(LEAD().toLowerCase());

    const entries = logOf(reply.requestId);
    expect(entries.every((entry) => String(entry.srih_actinguser).toLowerCase() === LEAD().toLowerCase())).toBe(true);
    expect(entries.map((entry) => String(entry.srih_detail))).toEqual(expect.arrayContaining([expect.stringContaining("door=suggestionAccepted"), expect.stringContaining("door=watchLinkMade")]));
    expect(entries.every((entry) => entry.srih_outcome === "allowed")).toBe(true);
  });

  it("fr_007 accepting a person with no role is 400 naming role, and nothing is written", async () => {
    const before = [rowsMadeFor("srih_links").length, rowsMadeFor("srih_watchdecisions").length];
    const reply = await decide(LEAD(), { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3002"), outcome: "accept" });
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ kind: "bad_request", field: "role" });
    expect([rowsMadeFor("srih_links").length, rowsMadeFor("srih_watchdecisions").length]).toEqual(before);
  });

  it("fr_007 accepting a person with a client-side role is 409 role_side_mismatch, and nothing is written", async () => {
    const before = [rowsMadeFor("srih_links").length, rowsMadeFor("srih_watchdecisions").length];
    const reply = await decide(LEAD(), { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3002"), outcome: "accept", role: CLIENT_ROLE() });
    expect(reply.status).toBe(409);
    expect(reply.body).toMatchObject({ kind: "refused", reason: "role_side_mismatch" });
    expect([rowsMadeFor("srih_links").length, rowsMadeFor("srih_watchdecisions").length]).toEqual(before);
  });

  it("fr_007 accepting an issue links it to the item and decides, as the Network Data Steward with edit on the issue", async () => {
    const issue = hubIdOfPackItem("PACK-ISS-80001");
    const reply = await decide(STEWARD(), { targetKind: "issue", targetId: issue, outcome: "accept" });
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    const after = reply.body as View;
    expect(after.suggestions.issues.map((entry) => entry.issueId)).not.toContain(issue);
    expect(after.links.find((link) => link.issue?.issueId === issue)).toMatchObject({ linkSource: "suggestion" });
    const pair = rowsMadeFor("srih_watchitemissues").find((row) => String(row._srih_issue_value).toLowerCase() === issue.toLowerCase())!;
    expect(pair).toMatchObject({ srih_linksource: "suggestion" });
    expect(rowsMadeFor("srih_watchdecisions").some((row) => String(row.srih_target).toLowerCase() === issue.toLowerCase() && row.srih_outcome === "accepted")).toBe(true);
  });

  it("fr_007 a user without the Q4 right is refused 403 before any input is looked at", async () => {
    const reply = await decide(READ_ONLY(), { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3003"), outcome: "reject" });
    expect(reply.status).toBe(403);
  });
});

describe("T-SUG-03 reject (fr_007, US2-3)", () => {
  it("fr_007 rejecting makes no link and remembers the decision; the pair is not shown to another allowed user nor after a later read", async () => {
    const issue = hubIdOfPackItem("PACK-ISS-60001");
    expect((await view(STEWARD())).suggestions.issues.map((entry) => entry.issueId)).toContain(issue);
    const linksBefore = [rowsMadeFor("srih_links").length, rowsMadeFor("srih_watchitemissues").length];
    const reply = await decide(LEAD(), { targetKind: "issue", targetId: issue, outcome: "reject" });
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    expect([rowsMadeFor("srih_links").length, rowsMadeFor("srih_watchitemissues").length]).toEqual(linksBefore);
    const decision = rowsMadeFor("srih_watchdecisions").find((row) => String(row.srih_target).toLowerCase() === issue.toLowerCase())!;
    expect(decision).toMatchObject({ srih_outcome: "rejected", srih_targetkind: "issue" });
    expect(String(decision._srih_decidedby_value).toLowerCase()).toBe(LEAD().toLowerCase());
    expect(logOf(reply.requestId).map((entry) => String(entry.srih_detail))).toEqual([expect.stringContaining("door=suggestionRejected")]);

    for (const user of [LEAD(), STEWARD(), READ_ONLY()]) {
      expect((await view(user)).suggestions.issues.map((entry) => entry.issueId), user).not.toContain(issue);
    }
    // A later watch read stores the same items again; the rejection stays.
    bench.advance(24 * 3_600_000);
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    expect((await view(STEWARD())).suggestions.issues.map((entry) => packItemOfHubId(entry.issueId))).not.toContain("PACK-ISS-60001");
  });
});

describe("T-SUG-02 the body (fr_007, FS-ACC-08)", () => {
  it("fr_007 a body that carries decidedBy is 400 naming it, and no decision is made", async () => {
    const before = rowsMadeFor("srih_watchdecisions").length;
    const reply = await decide(LEAD(), { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3004"), outcome: "reject", decidedBy: READ_ONLY() });
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ kind: "bad_request", field: "decidedBy" });
    expect(rowsMadeFor("srih_watchdecisions")).toHaveLength(before);
  });

  it("fr_007 a body outside the contract is 400 naming the field: a wrong outcome, a target that is not an id, a missing Idempotency-Key", async () => {
    const target = hubIdOfPackItem("PACK-PER-3004");
    expect((await decide(LEAD(), { targetKind: "person", targetId: target, outcome: "maybe" })).body).toMatchObject({ kind: "bad_request", field: "outcome" });
    expect((await decide(LEAD(), { targetKind: "person", targetId: "not-an-id", outcome: "reject" })).body).toMatchObject({ kind: "bad_request", field: "targetId" });
    expect((await decide(LEAD(), { targetKind: "team", targetId: target, outcome: "reject" })).body).toMatchObject({ kind: "bad_request", field: "targetKind" });
    const noKey = await bench.harness.callDoor(LEAD(), "POST", `/items/${ITEM}/decisions`, { body: { targetKind: "person", targetId: target, outcome: "reject" } });
    expect(noKey.body).toMatchObject({ kind: "bad_request", field: "Idempotency-Key" });
  });

  it("fr_007 a target that is not a suggestion is 409 not_suggested, and one the caller cannot open gets the same reply as a missing id", async () => {
    const retailPerson = await decide(LEAD(), { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-80001"), outcome: "reject" });
    const missing = await decide(LEAD(), { targetKind: "person", targetId: randomUUID(), outcome: "reject" });
    expect(retailPerson.status).toBe(409);
    expect(missing.status).toBe(409);
    expect(retailPerson.body).toEqual(missing.body);
    expect(retailPerson.body).toMatchObject({ kind: "refused", reason: "not_suggested" });
  });
});
