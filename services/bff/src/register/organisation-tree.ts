// F-014 (FR-018, FR-019, FR-020; contract TreeView): the tree of one organisation as the user sees it.
// - Ancestors: the visible ones, top first (a hidden level is skipped, the chain carries on above it).
// - Descendants: the organisations under the focus that the user may open, nested, taken breadth first so that the
//   levels nearest the focus are in before any deeper one. At most 500 nodes in all, ancestors included.
// - `truncated` is true when visible organisations were left out to keep to the 500, or when the store had more rows
//   than the door read. It says nothing about hidden ones, and no level number or count is ever given.
// - An organisation whose parent the user may not open hangs under its nearest visible ancestor, as if the hidden level
//   were not there: the tree is then the same as the tree of a hierarchy with that level removed (FR-020, FS-ACC-03),
//   and agrees with the ancestors the organisation's own tree shows.
import { visibleAbove, type OrganisationReader, type OrganisationRef, type ReadResult } from "./visible-organisation";

/** The most nodes a tree holds, counting the ancestors and every node of the descendants. */
export const MAX_TREE_NODES = 500;
/** The most ancestors a reply may hold (the contract's limit). */
export const MAX_ANCESTORS = 50;

export interface TreeNode {
  id: string;
  name: string;
  children: TreeNode[];
}

/** A visible organisation under the focus, with the parent id as stored. */
export interface UnitRow {
  id: string;
  name: string;
  parentOrganisation: string | null;
}

export interface OrganisationTree {
  focus: string;
  ancestors: OrganisationRef[];
  descendants: TreeNode;
  truncated: boolean;
}

/** The most hidden parents the tree looks above, one hierarchy query each. More are left out and the tree says so. */
const MAX_HIDDEN_PARENTS = 50;

/**
 * Gives each row whose stored parent the user may not open the nearest visible organisation above it as its parent.
 * Rows that share a hidden parent share the answer, so one query is made for each hidden parent, not each row. `rows`
 * are everything the store gave under the focus; `complete` is false when some hidden parents were not looked above.
 */
export async function reattachBelowHiddenLevels(
  reader: OrganisationReader, focusId: string, rows: readonly UnitRow[],
): Promise<ReadResult<{ rows: UnitRow[]; complete: boolean }>> {
  const visible = new Set([focusId, ...rows.map((row) => row.id)]);
  const asked = new Map<string, UnitRow>();
  for (const row of rows) {
    if (row.parentOrganisation !== null && !visible.has(row.parentOrganisation) && !asked.has(row.parentOrganisation)) asked.set(row.parentOrganisation, row);
  }
  const nearest = new Map<string, string>();
  let complete = true;
  for (const [hiddenParent, example] of asked) {
    if (nearest.size >= MAX_HIDDEN_PARENTS) { complete = false; break; }
    const above = await visibleAbove(reader, example.id);
    if (!above.ok) return above;
    const parent = above.value.find((row) => visible.has(row.id));
    // Nothing visible above it inside the tree: the row is left out rather than guessed at.
    nearest.set(hiddenParent, parent?.id ?? "");
  }
  return {
    ok: true,
    value: {
      complete,
      rows: rows.map((row) => (row.parentOrganisation !== null && !visible.has(row.parentOrganisation)
        ? { ...row, parentOrganisation: nearest.get(row.parentOrganisation) || null } : row)),
    },
  };
}

/** Name, then id: the same order every time, whatever order the store gave the rows in. */
const byNameThenId = (first: UnitRow, second: UnitRow) => first.name.localeCompare(second.name) || first.id.localeCompare(second.id);

/**
 * The tree. `ancestorsNearestFirst` are the visible organisations above the focus, nearest first. `rows` are the
 * visible organisations under it at any depth. `complete` is false when the door stopped reading before the end.
 */
export function organisationTreeOf(
  focus: OrganisationRef, ancestorsNearestFirst: readonly OrganisationRef[], rows: readonly UnitRow[], complete: boolean,
): OrganisationTree {
  // The nearest 50, shown top first.
  const ancestors = ancestorsNearestFirst.slice(0, MAX_ANCESTORS).reverse();
  const budget = MAX_TREE_NODES - ancestors.length;

  const childrenOf = new Map<string, UnitRow[]>();
  for (const row of rows) {
    if (row.parentOrganisation === null) continue;
    childrenOf.set(row.parentOrganisation, [...(childrenOf.get(row.parentOrganisation) ?? []), row]);
  }

  const root: TreeNode = { id: focus.id, name: focus.name, children: [] };
  let nodes = 1;
  let truncated = !complete;
  const queue: TreeNode[] = [root];
  const placed = new Set<string>([focus.id]);
  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    for (const child of [...(childrenOf.get(next.id) ?? [])].sort(byNameThenId)) {
      if (placed.has(child.id)) continue;
      if (nodes >= budget) { truncated = true; continue; }
      const node: TreeNode = { id: child.id, name: child.name, children: [] };
      next.children.push(node);
      placed.add(child.id);
      nodes += 1;
      queue.push(node);
    }
  }
  return { focus: focus.id, ancestors, descendants: root, truncated };
}
