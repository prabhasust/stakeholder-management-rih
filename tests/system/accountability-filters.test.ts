// F-026 T038 (TS-07; FR-005, FS-ACV-01, FS-DM-05, FS-ROL-01, BRU-09, FS-ADM-02, SC-002): the four filters, alone and
// together, against the answer key. For each `arrange=owner` view of the key with an owner, stakeholder or role filter,
// for each tester: the row ids over every page, `total` and `droppedFilters` equal the key. Then the cases the filters
// are built for:
// - the organisation of S1 and S2 holds `ACV-TWO-PEOPLE` once and `ACV-ORG-PEER` (an item of another person there);
// - role Regulator and the retired role "Former Liaison" both filter, and `ACV-TWO-ROLES` is listed once;
// - `ACV-NO-LINK` (no stakeholder at all) is never under a stakeholder;
// - `stakeholder` without `stakeholderKind` is 400 naming `stakeholderKind`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accountabilityKey, allListRows, callDoor, caseItemId, queryOf, testerId, viewById, viewsOf } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const FILTERS = ["owner", "stakeholder", "role"];

/** The list views of the key with at least one filter besides status, grouped by owner. */
const filterViews = () => viewsOf("listAccountabilityItems", undefined,
  (view) => view.query.arrange === undefined && Object.keys(view.query).some((name) => FILTERS.includes(name)));

async function rowIdsOf(viewId: string): Promise<string[]> {
  const view = viewById(viewId);
  const token = await system.tokenFor(testerId(view.tester));
  return (await allListRows(system, token, queryOf(view))).rowIds;
}

describe("TS-07 each filter and each pair equal the answer key (FR-005)", () => {
  it("sc_002 every filter view of the key, for every tester", async () => {
    const findings: string[] = [];
    let checked = 0;
    for (const view of filterViews()) {
      const token = await system.tokenFor(testerId(view.tester));
      const { replies, rowIds } = await allListRows(system, token, queryOf(view));
      checked += 1;
      const first = replies[0];
      if (first.status !== view.expected.httpStatus) { findings.push(`${view.viewId}: ${first.status}, key ${String(view.expected.httpStatus)}`); continue; }
      if (first.status !== 200) continue;
      if (JSON.stringify(rowIds) !== JSON.stringify(view.expected.rows)) findings.push(`${view.viewId}: rows differ from the key`);
      if (first.body.total !== view.expected.total) findings.push(`${view.viewId}: total ${first.body.total}, key ${String(view.expected.total)}`);
      if (first.body.droppedFilters !== view.expected.droppedFilters) findings.push(`${view.viewId}: dropped ${first.body.droppedFilters}, key ${String(view.expected.droppedFilters)}`);
    }
    expect(findings).toEqual([]);
    expect(checked).toBeGreaterThan(40);
  }, 600_000);

  it("fs_dm_05 the organisation holds an item linked to two of its people once, and a peer's item", async () => {
    const rows = await rowIdsOf("ACV-VIEW-ENGAGERGENERAL-ORG-S1");
    expect(rows.filter((id) => id === caseItemId("ACV-TWO-PEOPLE"))).toHaveLength(1);
    expect(rows).toContain(caseItemId("ACV-ORG-PEER"));
    expect(rows, "an item with no stakeholder is outside the organisation").not.toContain(caseItemId("ACV-NO-LINK"));
  }, 120_000);

  it("fs_rol_01 a role and a retired role both filter, and an item with two roles is listed once", async () => {
    const regulator = await rowIdsOf("ACV-VIEW-ENGAGERGENERAL-ROLE-REGULATOR");
    expect(regulator.filter((id) => id === caseItemId("ACV-TWO-ROLES"))).toHaveLength(1);
    const retired = await rowIdsOf("ACV-VIEW-ENGAGERGENERAL-ROLE-FORMER-LIAISON");
    expect(retired).toContain(caseItemId("ACV-RETIRED-ROLE"));
    expect(retired, "an item linked only as Regulator is outside the retired role").not.toContain(caseItemId("ACV-ISS-OPEN"));
  }, 120_000);

  it("fr_005 an item linked to no stakeholder is never under a stakeholder", async () => {
    for (const view of viewsOf("listAccountabilityItems", "engagerGeneral", (one) => one.query.stakeholder !== undefined)) {
      expect(await rowIdsOf(view.viewId), view.viewId).not.toContain(caseItemId("ACV-NO-LINK"));
    }
  }, 300_000);

  it("fr_005 a stakeholder without its kind is 400 naming stakeholderKind", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const reply = await callDoor(system, token, "listAccountabilityItems", { stakeholder: accountabilityKey().pack.stakeholders.S1.recordId });
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("stakeholderKind");
  }, 60_000);
});
