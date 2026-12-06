// F-014 T025 (TS-22; FR-018, FR-020, SYN-ORG-04): `getOrganisationTree` on the started system.
// - From each organisation of the answer key's hierarchy cases, as each key user, the tree equals the key: visible
//   ancestors top first, visible descendants, `truncated: false`.
// - From every organisation of the four-level hierarchy (ACT Government → City and Environment Directorate → Energy
//   Policy Branch → Gas Transition Section), as each key user who may open it, ancestors and descendants agree with
//   the seed under F-006's rule.
// - On a generated wide tree (more than 500 visible nodes), exactly 500 nodes over ancestors and descendants, taken
//   breadth first, and `truncated: true`.
//   ASSUMPTION: the pack has no organisation with more than 500 units, and FR-029 keeps earlier features' items as
//   they are, so the wide tree is generated in this test's own run through CON-08 as a data steward (synthetic names),
//   not added to the pack.
// - An organisation the user may not open, and an unknown id, give the same 404.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { keyEntries, keyUsers, problemWithoutRequestId, registerContractErrors, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";
import {
  createOrganisationsUnder, depthsOf, editorOf, getOrganisationTree, keyShapeOf, nodesOf, organisationNamed, type TreeView,
} from "../support/register-hierarchy";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const FOUR_LEVELS = ["ACT Government", "City and Environment Directorate", "Energy Policy Branch", "Gas Transition Section"];
const MAX_NODES = 500;

const accounts = () => seedTable("accounts");
const byId = (id: string) => accounts().find((row) => row.id === id);
const parentIdOf = (row: SeedRow) => (typeof row.row._parentaccountid_value === "string" ? row.row._parentaccountid_value : undefined);

/** The visible ancestors of an organisation, top first, a hidden level skipped (FR-020). */
function visibleAncestors(user: string, id: string): string[] {
  const chain: string[] = [];
  for (let parent = parentIdOf(byId(id)!); parent !== undefined; parent = byId(parent) ? parentIdOf(byId(parent)!) : undefined) {
    if (byId(parent) && userMayOpen(user, byId(parent)!)) chain.push(parent);
  }
  return chain.reverse();
}

/**
 * The nearest organisation above a row that the user may open. The store's `Under` and `Above` leave archived
 * organisations out, as every list does, so an archived level counts as not there.
 */
function nearestVisibleAbove(user: string, row: SeedRow): string | undefined {
  for (let parent = parentIdOf(row); parent !== undefined; parent = byId(parent) ? parentIdOf(byId(parent)!) : undefined) {
    const level = byId(parent);
    if (level && level.row.statecode !== 1 && userMayOpen(user, level)) return parent;
  }
  return undefined;
}

describe("TS-22 the tree equals the answer key (FR-018)", () => {
  it("fr_018 the key holds tree entries to compare", () => {
    expect(keyEntries().filter((entry) => entry.tree !== undefined).length).toBeGreaterThan(0);
  });

  it("fr_018 from each key organisation, as each key user, the tree equals the key and is valid", async () => {
    for (const entry of keyEntries().filter((candidate) => candidate.tree !== undefined)) {
      const label = `${entry.caseId} ${entry.seededUser}`;
      const focus = byId(entry.tree!.focus)!;
      const reply = await getOrganisationTree(system, await system.tokenFor(entry.seededUser), entry.tree!.focus);
      if (!userMayOpen(entry.seededUser, focus)) {
        expect(reply.status, `${label} hidden focus`).toBe(404);
        continue;
      }
      expect(reply.status, label).toBe(200);
      expect(registerContractErrors("TreeView", reply.body), label).toEqual([]);
      expect(keyShapeOf(reply.body as TreeView), label).toEqual(entry.tree);
    }
  }, 180_000);

  it("sys_org_04 from every organisation of the four levels, as each key user who may open it, the tree agrees with the seed", async () => {
    const levels = FOUR_LEVELS.map(organisationNamed);
    for (const user of keyUsers()) {
      const token = await system.tokenFor(user);
      for (const level of levels.filter((row) => userMayOpen(user, row))) {
        const label = `${String(level.row.name)} ${user}`;
        const reply = await getOrganisationTree(system, token, level.id);
        expect(reply.status, label).toBe(200);
        const tree = reply.body as TreeView;
        expect(tree.truncated, label).toBe(false);
        expect(tree.ancestors.map((ancestor) => ancestor.id), `${label} ancestors`).toEqual(visibleAncestors(user, level.id));
        // Each node's children are exactly the organisations the user may open whose nearest visible ancestor it is: a unit
        // under a hidden level hangs under the nearest visible one above (FR-020), as the unit's own tree says.
        for (const node of nodesOf(tree)) {
          const expected = accounts().filter((row) => row.row.statecode !== 1 && userMayOpen(user, row) && nearestVisibleAbove(user, row) === node.id).map((row) => row.id).sort();
          expect(node.children.map((child) => child.id).sort(), `${label} children of ${node.id}`).toEqual(expected);
        }
        // No level numbers or counts of hidden nodes: the contract's shape only (additionalProperties false).
        expect(registerContractErrors("TreeView", tree), label).toEqual([]);
      }
    }
  }, 300_000);

  it("fs_acc_04 an organisation the user may not open is the same 404 as an unknown id", async () => {
    const user = keyUsers().find((candidate) => accounts().some((row) => !userMayOpen(candidate, row)))!;
    const hidden = accounts().find((row) => !userMayOpen(user, row))!;
    const token = await system.tokenFor(user);
    const refused = await getOrganisationTree(system, token, hidden.id);
    const missing = await getOrganisationTree(system, token, randomUUID());
    expect(refused.status).toBe(404);
    expect(problemWithoutRequestId(refused)).toEqual(problemWithoutRequestId(missing));
  });
});

describe("TS-22 a wide tree is cut at 500 nodes, breadth first (FR-018)", () => {
  it("fr_018 more than 500 visible nodes → exactly 500 over ancestors and descendants, breadth first, truncated", async () => {
    // A branch of the four levels, with 30 units under it and 20 under each of the first 25 of those: 530 + 500 nodes.
    const branch = organisationNamed("Gas Transition Section");
    const steward = editorOf(branch)!;
    expect(steward, "a seeded user who may edit the branch").toBeDefined();
    const units = await createOrganisationsUnder(system, steward, branch, 30, "Wide tree unit");
    for (const unit of units.slice(0, 25)) {
      await createOrganisationsUnder(system, steward, { id: unit, scope: String(branch.record.scope), sensitivity: String(branch.record.sensitivity) }, 20, "Wide tree team");
    }

    const reply = await getOrganisationTree(system, await system.tokenFor(steward), branch.id);
    expect(reply.status).toBe(200);
    expect(registerContractErrors("TreeView", reply.body)).toEqual([]);
    const tree = reply.body as TreeView;
    expect(tree.truncated).toBe(true);
    const nodes = nodesOf(tree);
    expect(tree.ancestors.length + nodes.length).toBe(MAX_NODES);
    // Breadth first: every unit one level down is in before any node two levels down.
    const depths = depthsOf(tree);
    const seededChildren = accounts().filter((row) => parentIdOf(row) === branch.id && userMayOpen(steward, row)).length;
    expect([...depths.values()].filter((depth) => depth === 1).length).toBe(30 + seededChildren);
    expect(Math.max(...depths.values())).toBe(2);
  }, 300_000);
});
