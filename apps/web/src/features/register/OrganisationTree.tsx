// An organisation's place in its structure (F-014 FR-018, FR-020; UI-03): the organisations above it that the user may
// open, top first, then the organisation itself and the units below it, as a nested list.
//   - A unit with units of its own has a button that expands or collapses them; it works from the keyboard like any
//     button. The organisation's own units show at first, and the ones below them are collapsed.
//   - Each name is a link to that organisation's page; the organisation being shown is marked as the current one.
//   - There is no level number and no count of what the user may not open (FR-020). When the reply says it was cut to
//     keep to its size, the page says so in words (UI-03).
// If the tree cannot be read, this section shows the read message and the rest of the page still shows.
import { useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { ReadStateView } from "./ReadStateView";
import type { TreeView } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { recordPathOf } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { useRegisterRead } from "./useRegisterRead";

type TreeNode = TreeView["descendants"];

const nodeLink = (node: { id: string; name: string }) => <InAppLink path={recordPathOf("organisation", node.id)}>{node.name}</InAppLink>;

/** One unit and, when open, the units under it. */
function UnitItem({ node, open: startsOpen }: { node: TreeNode; open: boolean }) {
  const [open, setOpen] = useState(startsOpen);
  const hasUnits = node.children.length > 0;
  return (
    <li>
      {hasUnits && <><Toggle name={node.name} open={open} onToggle={() => setOpen(!open)} />{" "}</>}
      {nodeLink(node)}
      {hasUnits && open && (
        <ul>{node.children.map((child) => <UnitItem key={child.id} node={child} open={false} />)}</ul>
      )}
    </li>
  );
}

/** The button that opens or closes what is nested under a name. */
function Toggle({ name, open, onToggle }: { name: string; open: boolean; onToggle: () => void }) {
  return (
    <button type="button" aria-expanded={open} aria-label={`${open ? "Collapse" : "Expand"} ${name}`} onClick={onToggle}>
      {open ? "−" : "+"}
    </button>
  );
}

/** The tree as one nested list: each ancestor holds the next, the last holds the organisation and its units. */
function TreeList({ tree, ancestorIndex }: { tree: TreeView; ancestorIndex: number }) {
  const [open, setOpen] = useState(true);
  // The contract's reference may be null (a hidden parent elsewhere); an ancestor in a tree never is.
  const ancestors = tree.ancestors.filter((entry): entry is { id: string; name: string } => entry !== null);
  const ancestor = ancestors[ancestorIndex];
  if (ancestor === undefined) {
    const units = tree.descendants;
    return (
      <li>
        {units.children.length > 0 && <><Toggle name={units.name} open={open} onToggle={() => setOpen(!open)} />{" "}</>}
        <span aria-current="page"><strong>{units.name}</strong></span>
        {units.children.length > 0 && open && <ul>{units.children.map((child) => <UnitItem key={child.id} node={child} open={false} />)}</ul>}
      </li>
    );
  }
  return (
    <li>
      <Toggle name={ancestor.name} open={open} onToggle={() => setOpen(!open)} />{" "}
      {nodeLink(ancestor)}
      {open && <ul><TreeList tree={tree} ancestorIndex={ancestorIndex + 1} /></ul>}
    </li>
  );
}

export function OrganisationTree({ organisationId }: { organisationId: string }) {
  const client = useRegisterClient();
  const { state, tryAgain } = useRegisterRead(`tree:${organisationId}`, () => client.getOrganisationTree(organisationId));
  return (
    <section data-testid="organisation-tree" aria-labelledby="organisation-tree-heading">
      <h3 id="organisation-tree-heading">Structure</h3>
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(tree) => (
          <>
            <ul style={{ listStyle: "none", paddingLeft: 0 }}><TreeList tree={tree} ancestorIndex={0} /></ul>
            {tree.truncated && <p data-testid="tree-truncated">{REGISTER_WORDS.treeTruncated}</p>}
          </>
        )}
      </ReadStateView>
    </section>
  );
}
