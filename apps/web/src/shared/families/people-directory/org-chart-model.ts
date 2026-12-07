// What the organisation chart and its list view both work from (F-050 FR-025, FR-028): the tree the caller gives, which nodes are
// open, and the path from the top to a node. The tree holds only organisations the user may see, so nothing here counts or
// names a level that was left out.

export interface ChartNode {
  id: string;
  name: string;
  children: readonly ChartNode[];
}

/** One node in the order the chart draws it, with the level it sits at (the top is level 0). */
export interface VisibleNode {
  node: ChartNode;
  level: number;
  parentId: string | null;
}

/** The nodes shown now, parents before their children: a node's children are listed only when it is open. */
export function visibleNodes(root: ChartNode, open: ReadonlySet<string>): VisibleNode[] {
  const shown: VisibleNode[] = [];
  function visit(node: ChartNode, level: number, parentId: string | null) {
    shown.push({ node, level, parentId });
    if (open.has(node.id)) for (const child of node.children) visit(child, level + 1, node.id);
  }
  visit(root, 0, null);
  return shown;
}

/** The nodes from the top down to the one with this id, or an empty list when the id is not in the tree. */
export function pathTo(root: ChartNode, id: string): ChartNode[] {
  if (root.id === id) return [root];
  for (const child of root.children) {
    const below = pathTo(child, id);
    if (below.length > 0) return [root, ...below];
  }
  return [];
}
