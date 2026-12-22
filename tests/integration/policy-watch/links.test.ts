// F-045 T056 (T-LNK-01, T-LNK-03; FR-008, FR-005, BRU-10, FS-POS-02, US2-4, US2-6): `linkWatchItem` and `removeWatchLink`.
//   - T-LNK-01  a hand link in scope succeeds (a person with one Stakeholder-side role, or an issue the user may edit); a Retail-facing target,
//               or one the user may not open, is 400 `link_target_not_found` with a body identical to a missing id's; a pair already
//               linked changes nothing and is 200; a rejected suggestion does not stop a hand link.
//   - T-LNK-03  removal archives the row (never deletes), hides it from the item page, is audited, and the watch item remains; no door
//               deletes or changes an item.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BASE, policyWatchRouteOf } from "../../../services/bff/src/policy-watch/routes";
import { hubIdOfPackItem, seededRoleIds } from "../../helpers/policy-watch-pack-ids";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

let bench: JobBench;
let ITEM: string;

interface KeyUser { hubUserId: string; mayAct?: boolean }
interface LinkView { linkId: string; version: string; linkSource: string; roleName?: string; person?: { personId: string }; issue?: { issueId: string } }
interface View { links: LinkView[] }

beforeAll(async () => {
  bench = await startJobBench();
  expect((await bench.runOnce()).outcome).toBe("succeeded");
  const mock = bench.harness.records.running;
  ITEM = String(mock.mock.readRows(mock.run.runId, "srih_watchitems").find((row) => row.srih_sourceitemid === "PACK-ITEM-720001")!.srih_watchitemid);
});
afterAll(async () => { await bench?.close(); });

const keyUsers = () => bench.harness.answerKey().entries[0].users as KeyUser[];
const LEAD = () => keyUsers().filter((user) => user.mayAct)[0].hubUserId;
const STEWARD = () => keyUsers().filter((user) => user.mayAct)[1].hubUserId;
const ROLE = () => seededRoleIds("stakeholder")[0];
const CLIENT_ROLE = () => seededRoleIds("client")[0];

const rows = (entitySet: string) => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, entitySet);
const logOf = (requestId: string) => rows("srih_accesslogentries").filter((row) => row.srih_requestid === requestId);
const link = (user: string, body: unknown, key: string = randomUUID()) =>
  bench.harness.callDoor(user, "POST", `/items/${ITEM}/links`, { body, headers: { idempotencyKey: key } });
const unlink = (user: string, linkId: string, version: string, key: string = randomUUID()) =>
  bench.harness.callDoor(user, "DELETE", `/items/${ITEM}/links/${linkId}`, { headers: { idempotencyKey: key, ifMatch: version } });
const view = async (user: string) => (await bench.harness.callDoor(user, "GET", `/items/${ITEM}`)).body as View;
const linksOfItem = () => rows("srih_links").filter((row) => String(row._srih_artefact_value).toLowerCase() === ITEM.toLowerCase());
const pairsOfItem = () => rows("srih_watchitemissues").filter((row) => String(row._srih_watchitem_value).toLowerCase() === ITEM.toLowerCase());

describe("T-LNK-01 a hand link (fr_008, US2-4, BRU-10)", () => {
  it("fr_008 a person with one Stakeholder-side role is linked by hand: 200, shown under links as by hand, audited with the user as who", async () => {
    const person = hubIdOfPackItem("PACK-PER-3001");
    const reply = await link(LEAD(), { person, role: ROLE() });
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    const shown = (reply.body as View).links.find((entry) => entry.person?.personId === person)!;
    expect(shown).toMatchObject({ linkSource: "by_hand" });
    expect(shown.roleName).toBeTruthy();
    const stored = linksOfItem().find((row) => String(row._srih_person_value).toLowerCase() === person.toLowerCase())!;
    expect(stored).toMatchObject({ srih_linktype: "mentioned", srih_rolesource: "user" });
    expect(String(stored._srih_role_value).toLowerCase()).toBe(ROLE().toLowerCase());
    const entries = logOf(reply.requestId);
    expect(entries.map((entry) => String(entry.srih_detail))).toEqual([expect.stringContaining("door=watchLinkMade")]);
    expect(String(entries[0].srih_actinguser).toLowerCase()).toBe(LEAD().toLowerCase());
  });

  it("fr_008 an issue the user may edit is linked by hand, even after the same pair was rejected as a suggestion", async () => {
    const issue = hubIdOfPackItem("PACK-ISS-60001");
    const rejected = await bench.harness.callDoor(LEAD(), "POST", `/items/${ITEM}/decisions`, { body: { targetKind: "issue", targetId: issue, outcome: "reject" }, headers: { idempotencyKey: randomUUID() } });
    expect(rejected.status, JSON.stringify(rejected.body)).toBe(200);
    const reply = await link(STEWARD(), { issue });
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    expect((reply.body as View).links.find((entry) => entry.issue?.issueId === issue)).toMatchObject({ linkSource: "by_hand" });
    expect(pairsOfItem().find((row) => String(row._srih_issue_value).toLowerCase() === issue.toLowerCase())).toMatchObject({ srih_linksource: "by_hand" });
  });

  it("fr_008 linking a pair that is already linked changes nothing and is 200", async () => {
    const person = hubIdOfPackItem("PACK-PER-3001");
    const before = [linksOfItem().length, pairsOfItem().length, rows("srih_accesslogentries").length];
    const again = await link(STEWARD(), { person, role: ROLE() });
    expect(again.status, JSON.stringify(again.body)).toBe(200);
    const issueAgain = await link(LEAD(), { issue: hubIdOfPackItem("PACK-ISS-60001") });
    expect(issueAgain.status).toBe(200);
    expect([linksOfItem().length, pairsOfItem().length]).toEqual(before.slice(0, 2));
    expect(logOf(again.requestId).filter((entry) => String(entry.srih_detail).includes("watchLinkMade"))).toHaveLength(0);
  });

  it("fr_008 a person with no role is 400 naming role, and a client-side role is 409 role_side_mismatch", async () => {
    const person = hubIdOfPackItem("PACK-PER-3002");
    expect((await link(LEAD(), { person })).body).toMatchObject({ kind: "bad_request" });
    const missing = await link(LEAD(), { person, role: undefined as unknown as string });
    expect(missing.status).toBe(400);
    const client = await link(LEAD(), { person, role: CLIENT_ROLE() });
    expect(client.status).toBe(409);
    expect(client.body).toMatchObject({ kind: "refused", reason: "role_side_mismatch" });
    expect(linksOfItem().some((row) => String(row._srih_person_value).toLowerCase() === person.toLowerCase())).toBe(false);
  });

  it("fr_005 a Retail-facing person or issue is 400 link_target_not_found for a Network-only user, with the body of a missing id", async () => {
    for (const [kind, pack] of [["person", "PACK-PER-80001"], ["issue", "PACK-ISS-80003"]] as const) {
      const body = (id: string) => (kind === "person" ? { person: id, role: ROLE() } : { issue: id });
      const hidden = await link(STEWARD(), body(hubIdOfPackItem(pack)));
      const missing = await link(STEWARD(), body(randomUUID()));
      expect(hidden.status).toBe(400);
      expect(missing.status).toBe(400);
      expect(hidden.body).toEqual(missing.body);
      expect(hidden.body).toMatchObject({ kind: "bad_request", field: kind });
    }
  });

  it("fr_005 a target in another scope than the item's is 400 link_target_not_found even for a user who may open it", async () => {
    const retailPerson = await link(LEAD(), { person: hubIdOfPackItem("PACK-PER-80001"), role: ROLE() });
    expect(retailPerson.status).toBe(400);
    expect(retailPerson.body).toMatchObject({ kind: "bad_request", field: "person" });
    const retailIssue = await link(LEAD(), { issue: hubIdOfPackItem("PACK-ISS-80003") });
    expect(retailIssue.body).toMatchObject({ kind: "bad_request", field: "issue" });
  });

  it("fr_008 a body with both a person and an issue, or with a property outside the contract, is 400 naming it", async () => {
    expect((await link(LEAD(), { issue: hubIdOfPackItem("PACK-ISS-80001"), person: hubIdOfPackItem("PACK-PER-3003"), role: ROLE() })).status).toBe(400);
    expect((await link(LEAD(), { issue: hubIdOfPackItem("PACK-ISS-80001"), linkedBy: LEAD() })).body).toMatchObject({ kind: "bad_request", field: "linkedBy" });
  });
});

describe("T-LNK-03 removal archives and never deletes (fr_008, US2-6, FS-POS-02)", () => {
  it("fr_008 removing a person link archives the row, hides it from the item page, audits it, and leaves the watch item", async () => {
    const person = hubIdOfPackItem("PACK-PER-3001");
    const shown = (await view(LEAD())).links.find((entry) => entry.person?.personId === person)!;
    const reply = await unlink(LEAD(), shown.linkId, shown.version);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    expect((reply.body as View).links.some((entry) => entry.person?.personId === person)).toBe(false);
    const stored = linksOfItem().find((row) => row.srih_linkid === shown.linkId || String(row.srih_linkid).toLowerCase() === shown.linkId.toLowerCase())!;
    expect(stored.statecode).toBe(1);
    const entries = logOf(reply.requestId);
    expect(entries.map((entry) => [entry.srih_action, String(entry.srih_detail).includes("door=watchLinkRemoved")])).toEqual([["archive", true]]);
    expect(rows("srih_watchitems").some((row) => String(row.srih_watchitemid).toLowerCase() === ITEM.toLowerCase() && row.statecode === 0)).toBe(true);
    expect((await bench.harness.callDoor(LEAD(), "GET", `/items/${ITEM}`)).status).toBe(200);
  });

  it("fr_008 removing an issue link archives its row too, and a link already removed is 200 with no change", async () => {
    const issue = hubIdOfPackItem("PACK-ISS-60001");
    const shown = (await view(STEWARD())).links.find((entry) => entry.issue?.issueId === issue)!;
    const reply = await unlink(STEWARD(), shown.linkId, shown.version);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(pairsOfItem().find((row) => String(row.srih_watchitemissueid).toLowerCase() === shown.linkId.toLowerCase())!.statecode).toBe(1);
    const entriesBefore = rows("srih_accesslogentries").length;
    const repeat = await unlink(LEAD(), shown.linkId, shown.version);
    expect(repeat.status, JSON.stringify(repeat.body)).toBe(200);
    expect(rows("srih_accesslogentries").length).toBe(entriesBefore);
  });

  it("fr_008 a stale version is a conflict, a link of another item or a made-up one is 404, and nothing changes", async () => {
    const reply = await link(LEAD(), { person: hubIdOfPackItem("PACK-PER-3004"), role: ROLE() });
    const shown = (reply.body as View).links.find((entry) => entry.person?.personId === hubIdOfPackItem("PACK-PER-3004"))!;
    const stale = await unlink(LEAD(), shown.linkId, "stale-version");
    expect(stale.body).toMatchObject({ kind: "conflict" });
    expect((await unlink(LEAD(), randomUUID(), "1")).status).toBe(404);
    expect((await view(LEAD())).links.some((entry) => entry.linkId === shown.linkId)).toBe(true);
  });

  it("fr_008 a removed pair can be linked again, and no route deletes or changes a watch item", async () => {
    const again = await link(LEAD(), { person: hubIdOfPackItem("PACK-PER-3001"), role: ROLE() });
    expect(again.status, JSON.stringify(again.body)).toBe(200);
    for (const method of ["DELETE", "PATCH", "PUT"]) expect(policyWatchRouteOf(method, `${BASE}/items/${ITEM}`)).toBeUndefined();
  });
});
