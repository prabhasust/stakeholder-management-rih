// F-021 T057 (TS-20; FR-018, FS-ROL-01, FS-DM-05): "has role X" on the commitments list, through the started system.
// - For every stakeholder and client role in the pack, the list holds the commitments with a link the user may open that
//   holds the role, and no others.
// - A link the user may not open never makes a commitment match: COM-HIDDEN-PERSON is not found by a role held only on a
//   link that user cannot open.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentDoors, commitmentLayout, laidCommitment } from "../support/commitment-doors";
import { caseIdOf, keyedLists, listEverything, namedRows } from "../support/commitment-lists";
import { users } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

describe("T057 the role filter (FR-018)", () => {
  it("fs_rol_01 every role-filtered list in the key is the same commitments in the same order", async () => {
    const lists = keyedLists().filter((list) => list.filter.role !== undefined);
    expect(lists.length).toBeGreaterThan(5);
    const findings: string[] = [];
    for (const list of lists) {
      const { rows } = await listEverything(system, await system.tokenFor(list.user), { role: list.filter.role, status: list.filter.status });
      const got = namedRows(rows).map(caseIdOf);
      const wanted = list.rows.map((row) => row.caseId);
      if (JSON.stringify(got) !== JSON.stringify(wanted)) findings.push(`${list.user.slice(-6)} role ${list.filter.role}: got ${got.join(",")}; the key has ${wanted.join(",")}`);
    }
    expect(findings).toEqual([]);
  }, 300_000);

  it("fs_rol_01 for each role in the pack the lead is given the commitments with a visible link holding it", async () => {
    const token = await system.tokenFor(users().lead);
    const everything = new Set((await listEverything(system, token, { status: "all" })).rows.map(caseIdOf));
    const roles = [...new Set(commitmentLayout().commitments.flatMap((one) => one.links.map((link) => link.roleId)))];
    expect(roles.length).toBeGreaterThan(3);
    for (const role of roles) {
      const wanted = commitmentLayout().commitments
        .filter((one) => everything.has(one.caseId) && one.links.some((link) => link.roleId === role)).map((one) => one.caseId).sort();
      const { rows } = await listEverything(system, token, { status: "all", role });
      expect(namedRows(rows).map(caseIdOf).sort(), `role ${role}`).toEqual(wanted);
    }
  }, 120_000);

  it("fs_dm_05 a role held only on a link the user may not open never makes a commitment match", async () => {
    const hidden = laidCommitment("COM-HIDDEN-PERSON");
    const roleOf = hidden.links[0].roleId;
    const shown = await listEverything(system, await system.tokenFor(users().lead), { status: "all", role: roleOf });
    expect(shown.rows.map(caseIdOf)).toContain("COM-HIDDEN-PERSON");
    // The key says, per user, whether the commitment is in that user's role list: every user it names for this case.
    const askers = keyedLists().filter((list) => list.filter.role === roleOf);
    expect(askers.length).toBeGreaterThan(0);
    for (const asker of askers) {
      const { rows } = await listEverything(system, await system.tokenFor(asker.user), { role: roleOf, status: asker.filter.status });
      expect(rows.map(caseIdOf).includes("COM-HIDDEN-PERSON"), asker.user).toBe(asker.rows.some((row) => row.caseId === "COM-HIDDEN-PERSON"));
    }
  }, 120_000);

  it("fs_rol_01 a role that no link holds gives an empty page, not a refusal", async () => {
    const reply = await commitmentDoors.list(system, await system.tokenFor(users().lead), { role: "3e5b7c40-0000-4000-8000-00000000dead", status: "all" });
    expect(reply.status).toBe(200);
    expect((reply.body as { rows: unknown[]; total: number }).rows).toEqual([]);
    expect((reply.body as { total: number }).total).toBe(0);
  });
});
