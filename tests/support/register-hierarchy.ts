// F-014 T025: what the hierarchy tests share (TS-22 to TS-25). It calls the tree door T026 builds, turns a tree reply
// into the answer key's shape, makes organisations under one through CON-08 as a user (for the wide tree), and finds
// the seeded users and organisations each case needs, from the seed and F-006's own rules.
// Test-only: nothing here is loaded by the hub or a mock (tests/security/answer-key-not-loaded.test.ts).
import { randomUUID } from "node:crypto";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { connectorOf, userContextOf } from "./register-owners";
import { isArchived, seedTable, userMayOpen, type SeedRow } from "./register-doors";
import { factsOfSeed, mayDo, newOrganisationBody } from "./register-writes";

/** The tree door (contract `getOrganisationTree`). */
export function getOrganisationTree(system: StartedSystem, token: string, id: string, requestId?: string): Promise<DoorReply> {
  return callBackend(system, token, "GET", `/api/v1/register/organisations/${id}/tree`, { requestId });
}

export interface TreeNode { id: string; name: string; children: TreeNode[] }
export interface TreeView { focus: string; ancestors: Array<{ id: string; name: string }>; descendants: TreeNode; truncated: boolean }

/**
 * A tree reply in the answer key's shape: ancestors as ids top first, and descendants as nested maps of child id to
 * its own children, without the focus node itself (the key's `descendants` is the focus's children).
 */
export function keyShapeOf(tree: TreeView): { focus: string; ancestors: string[]; descendants: Record<string, unknown>; truncated: boolean } {
  const mapOf = (node: TreeNode): Record<string, unknown> => Object.fromEntries([...node.children].sort((first, second) => first.id.localeCompare(second.id))
    .map((child) => [child.id, mapOf(child)]));
  return { focus: tree.focus, ancestors: tree.ancestors.map((ancestor) => ancestor.id), descendants: mapOf(tree.descendants), truncated: tree.truncated };
}

/** Every node of a tree's descendants part, the focus node included, breadth first. */
export function nodesOf(tree: TreeView): TreeNode[] {
  const nodes: TreeNode[] = [];
  const queue = [tree.descendants];
  while (queue.length > 0) {
    const node = queue.shift()!;
    nodes.push(node);
    queue.push(...node.children);
  }
  return nodes;
}

/** The depth of each node below the focus (the focus is 0). */
export function depthsOf(tree: TreeView): Map<string, number> {
  const depths = new Map<string, number>();
  const visit = (node: TreeNode, depth: number) => { depths.set(node.id, depth); for (const child of node.children) visit(child, depth + 1); };
  visit(tree.descendants, 0);
  return depths;
}

/**
 * Creates organisations under one through CON-08 as a user, each with a synthetic name and the same scope and level as
 * the parent, as the register's create door writes them (responsible person the user, verified, made in the hub).
 * Returns their ids. Used for the generated wide tree (more than 500 visible nodes).
 */
export async function createOrganisationsUnder(
  system: StartedSystem, hubUserId: string, parent: SeedRow | { id: string; scope: string; sensitivity: string }, count: number, namePrefix: string,
): Promise<string[]> {
  const scope = "record" in parent ? String(parent.record.scope) : parent.scope;
  const sensitivity = "record" in parent ? String(parent.record.sensitivity) : parent.sensitivity;
  const template = newOrganisationBody(seedTable("accounts")[0], scope, sensitivity);
  const connector = connectorOf(system);
  const ids: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const created = await connector.createRecord(userContextOf(system, hubUserId), "organisation", {
      name: `${namePrefix} ${String(index + 1).padStart(4, "0")}`, parentOrganisation: parent.id,
      group: template.group, organisationType: template.organisationType, status: template.organisationStatus,
      scope, sensitivity, responsiblePerson: hubUserId, verified: true, source: "hub",
    } as never);
    if (created.status !== "success") throw new Error(`Organisation ${index + 1} under ${parent.id} was not created: ${created.error.category}.`);
    ids.push(created.value.id);
  }
  return ids;
}

/** A seeded user who may edit the organisation (F-006's decision on its stored facts). */
export function editorOf(row: SeedRow): string | undefined {
  return seededUsers().map((user) => user.hubUserId).find((user) => userMayOpen(user, row) && mayDo(user, "edit", factsOfSeed(row)));
}

/** Seeded users who may open the organisation but whom F-006 refuses `edit` on it. */
export function openersWhoMayNotEdit(row: SeedRow): string[] {
  return seededUsers().map((user) => user.hubUserId).filter((user) => userMayOpen(user, row) && !mayDo(user, "edit", factsOfSeed(row)));
}

/** The seed's organisation rows by name (current or earlier name). */
export function organisationNamed(name: string): SeedRow {
  const found = seedTable("accounts").find((row) => row.row.name === name || row.row.srih_earliername === name);
  if (!found) throw new Error(`No seeded organisation named ${name}.`);
  return found;
}

/** The children of an organisation in the seed (any scope, as the store holds them). */
export function childrenInSeed(id: string): SeedRow[] {
  return seedTable("accounts").filter((row) => row.row._parentaccountid_value === id && !isArchived(row));
}

/** An organisation id no record has. */
export const unknownOrganisationId = (): string => randomUUID();
