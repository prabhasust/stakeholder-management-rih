// F-015 (FR-018; DEC-F015-COORD-07): the role links this step adds are found by the role filters earlier features built, not only
// by the lens. The F-023 risk register and F-025 ASM-ROLES checks leave F-015's rows out (tests/support/f015-role-lens-rows.ts),
// so this test holds what those filters must find of F-015's cases, with F-015's rows in:
//   - the risk register filtered by a role lists each risk of RL-ROLES-ON-TYPES and RL-SCOPE-SPREAD that has a link in that role,
//     for a seeded user who may open the risk and the link;
//   - the priority list filtered by a role lists each person F-015 links in that role on a confirmed meeting, and the person's
//     organisation, for each ASM-ROLES user and role of the F-025 key who may open the meeting, the link and the person.
// The expected ids come from the case plan (layoutRoleLens), never from the hub. The mock is early warning only (NFR-INT-11).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { layoutRoleLens, loadRoleLensInputs, type LaidLink, type SeedRow } from "../../data/synthetic/role-lens-items";
import type { StartedSystem } from "../helpers/started-system";
import { isRoleLensItem } from "../support/f015-role-lens-rows";
import { isF031Item } from "../support/f031-pack-items";
import { hubUsers } from "../support/register-pack";
import { allPages, entriesOf, expectedOf, queryOf, startRelationshipSystem } from "../support/relationship-key";
import { riskDoors, riskKey } from "../support/risk-doors";
import { seedRow, userMayOpen } from "../support/seed-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startRelationshipSystem(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The case plan as the generator lays it out, from the seed rows of every earlier step. */
function caseLayout() {
  const records = (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<SeedRow & { sensitivity: string }> }).records;
  // DEC-F031-PACK-01: the generator plans these cases before F-031's rows exist, so the plan is rebuilt without them too.
  const rows: SeedRow[] = records.filter((record) => !isRoleLensItem(record.itemId) && !isF031Item(record.itemId) && !record.itemId.startsWith("FAULT-"))
    .map((record) => ({ itemId: record.itemId, scope: String(record.scope), sensitivity: record.sensitivity as SeedRow["sensitivity"], mockSeedForm: record.mockSeedForm }));
  return layoutRoleLens(loadRoleLensInputs(hubUsers(), rows));
}

/** The links of the added-link cases on a record of one type, each with that record's id. */
function caseLinksOn(type: "risk" | "interaction"): LaidLink[] {
  const layout = caseLayout();
  const ofType = new Set(layout.cases.flatMap((laid) => laid.records.filter((record) => record.type === type).map((record) => record.id)));
  return layout.links.filter((link) => ofType.has(link.recordId) && link.roleId !== null);
}

/** Whether a seeded user may open every one of the seed rows named. */
const mayOpenAll = (userId: string, ids: readonly string[]) => ids.every((id) => {
  const row = seedRow(id);
  return row !== undefined && userMayOpen(userId, row);
});

describe("FR-018 the role filters earlier features built find F-015's role links", () => {
  it("the risk register filtered by a role lists each case risk with a link in that role (F-023 listRisks)", async () => {
    const links = caseLinksOn("risk");
    expect(links.length, "the case plan puts role links on risks").toBeGreaterThan(0);
    const users = [...new Set(riskKey().entries.map((entry) => entry.seededUser))];
    let checked = 0;
    for (const link of links) {
      const user = users.find((candidate) => mayOpenAll(candidate, [link.recordId, link.id]));
      if (user === undefined) continue;
      const token = await system.tokenFor(user);
      const ids: string[] = [];
      let cursor: string | undefined;
      do {
        const reply = await riskDoors.list(system, token, { role: link.roleId!, pageSize: 100, cursor });
        expect(reply.status, reply.text).toBe(200);
        const page = reply.body as unknown as { rows: Array<{ id: string }>; nextCursor?: string };
        ids.push(...page.rows.map((row) => row.id));
        cursor = page.nextCursor;
      } while (cursor !== undefined);
      expect(ids, `${link.itemId} ${link.roleName} as ${user}`).toContain(link.recordId);
      checked += 1;
    }
    // Both risks of the plan (RL-ROLES-ON-TYPES and the RL-SCOPE-SPREAD canary) have a user of the risk key who may open them.
    expect(new Set(links.filter((link) => users.some((user) => mayOpenAll(user, [link.recordId, link.id]))).map((link) => link.recordId)).size).toBe(2);
    expect(checked).toBeGreaterThan(0);
  }, 120_000);

  it("the priority list filtered by a role lists each person F-015 links in that role on a confirmed meeting, and the organisation (F-025 ASM-ROLES)", async () => {
    const links = caseLinksOn("interaction");
    let expectedSeen = 0;
    for (const entry of entriesOf("ASM-ROLES")) {
      for (const order of (expectedOf(entry).priorityOrder ?? []).filter((candidate) => candidate.configurationId === "default")) {
        // A user the key gives no list at all (stakeholderIds empty: no relationship profile) is not asked.
        if (order.stakeholderIds.length === 0) continue;
        const role = (order.filter as { role?: string }).role;
        const seen = links.filter((link) => link.roleId === role && mayOpenAll(entry.seededUser, [link.recordId, link.id, link.personId]));
        if (seen.length === 0) continue;
        const { items } = await allPages(system, entry.seededUser, `/priority?${queryOf({ ...(order.filter as Record<string, string>), pageSize: "100" })}`, (body) => body.rows);
        const listed = (items as Array<{ stakeholder: { id: string } }>).map((row) => row.stakeholder.id);
        for (const link of seen) {
          const label = `${link.itemId} ${link.roleName} as ${entry.seededUser}`;
          expect(listed, label).toContain(link.personId);
          const organisation = String(seedRow(link.personId)?.row._parentcustomerid_value ?? "");
          if (organisation !== "" && mayOpenAll(entry.seededUser, [organisation])) expect(listed, `${label} organisation`).toContain(organisation);
          expectedSeen += 1;
        }
      }
    }
    // A check over nothing proves nothing: the ASM-ROLES users see F-015 people in the key's roles.
    expect(expectedSeen).toBeGreaterThan(0);
  }, 300_000);
});
