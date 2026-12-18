// F-026 T027 (TS-06; FR-001, FR-002, FR-004, FR-014, FS-ACV-01, FS-DM-08, FS-REG-06, FS-COM-02, FS-POS-01, NFR-DAT-09, SC-001):
// the list grouped by owner, against the answer key. For each `arrange=owner` view of the key that the list door answers
// alone (the default and each `status`; the filter views are T038's), for each tester: the row ids in order over every
// page, the owner group order, each row's pinned sub-group, and `total` equal the key; a refused tester gets the key's 403.
// The default holds open items only; a commitment row has its due date and an issue or risk row has none; every reply
// matches the contract, which has no place for a per-owner number.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { validateAccountabilityReply } from "../helpers/accountability-reply-validator";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { allListRows, callDoor, caseItemId, queryOf, testerId, viewsOf } from "../support/accountability-doors";
import { f034RowIdsOf } from "../support/f034-admin-rows";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface ListedRow { id: string; type: string; owner: { id: string } | null; dueDate: string | null; dueState: string }

/** The list views the list door answers with no owner, stakeholder or role filter. */
const statusViews = () => viewsOf("listAccountabilityItems", undefined, (view) => Object.keys(view.query).every((name) => name === "status"));

describe("TS-06 the list grouped by owner equals the answer key (FR-001, FR-004)", () => {
  it("sc_001 every status view of the key, for every tester", async () => {
    const findings: string[] = [];
    let checked = 0;
    for (const view of statusViews()) {
      const token = await system.tokenFor(testerId(view.tester));
      const { replies, rowIds } = await allListRows(system, token, queryOf(view));
      checked += 1;
      const first = replies[0];
      if (first.status !== view.expected.httpStatus) { findings.push(`${view.viewId}: ${first.status}, key ${String(view.expected.httpStatus)}`); continue; }
      for (const reply of replies) {
        const problems = validateAccountabilityReply("list", reply.status, reply.body);
        if (problems.length > 0) findings.push(`${view.viewId}: ${problems.join("; ")}`);
      }
      if (first.status !== 200) continue;
      const rows = replies.flatMap((reply) => reply.body.rows as ListedRow[]);
      if (JSON.stringify(rowIds) !== JSON.stringify(view.expected.rows)) findings.push(`${view.viewId}: rows differ from the key`);
      if (first.body.total !== view.expected.total) findings.push(`${view.viewId}: total ${first.body.total}, key ${String(view.expected.total)}`);
      const groups = [...new Set(rows.map((row) => row.owner?.id ?? null))];
      if (JSON.stringify(groups) !== JSON.stringify(view.expected.ownerGroupOrder)) findings.push(`${view.viewId}: owner groups differ from the key`);
      const pinned = view.expected.pinnedGroupOf as Record<string, string | null>;
      for (const row of rows) {
        const group = row.dueState === "none" ? null : row.dueState;
        if (group !== pinned[row.id]) findings.push(`${view.viewId}: ${row.id} pinned ${String(group)}, key ${String(pinned[row.id])}`);
      }
    }
    expect(findings).toEqual([]);
    expect(checked).toBeGreaterThan(30);
  }, 600_000);

  it("fr_002 the default holds open items only and hides a closed issue, a done and a cancelled commitment", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const { rowIds } = await allListRows(system, token, {});
    expect(rowIds.length).toBeGreaterThan(0);
    for (const caseId of ["ACV-ISS-CLOSED", "ACV-COM-DONE", "ACV-COM-CANC"]) expect(rowIds, caseId).not.toContain(caseItemId(caseId));
    expect(rowIds).toContain(caseItemId("ACV-ISS-OPEN"));
  }, 120_000);

  it("fs_com_02 a commitment row shows its due date; an issue or a risk row has none", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const reply = await callDoor(system, token, "listAccountabilityItems", { status: "all", pageSize: "100" });
    expect(reply.status, reply.text).toBe(200);
    const rows = reply.body.rows as ListedRow[];
    const byType = (type: string) => rows.filter((row) => row.type === type);
    expect(byType("commitment").length).toBeGreaterThan(0);
    // F-034, merged after F-026, adds one commitment brought over from the old system with no due date (FR-033;
    // FS-MIG-01, FS-MIG-03), so it was not made under FS-COM-01's "all fields required". It is left out by id and shows
    // null; every other commitment row still has its date.
    const migrated = f034RowIdsOf("srih_commitments", "srih_commitmentid");
    for (const row of byType("commitment")) {
      if (migrated.has(row.id)) expect(row.dueDate, row.id).toBeNull();
      else expect(row.dueDate, row.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    for (const row of [...byType("issue"), ...byType("risk")]) expect(row.dueDate, row.id).toBeNull();
  }, 120_000);
});
