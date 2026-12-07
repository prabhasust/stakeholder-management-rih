// An organisation's place in its structure (F-014 FR-018, FR-020; F-050 FR-025, FR-028; UI-03, UI-43): the organisations above
// it that the user may open, top first, then the organisation itself and the units below it, drawn as the organisation chart.
//   - The chart is drawn from the one `getOrganisationTree` reply: the visible ancestors, top first, each the parent of the
//     next, then the organisation with its units. No second read.
//   - Each node with units has a button that expands or collapses it. "Show as list" gives the same nodes as a tree you move
//     through with the arrow keys; under 768 CSS pixels the page opens in that list.
//   - A node other than the one being shown has an "Open" link to its page, with the preview card.
//   - There is no level number and no count of what the user may not open (F-014 FR-020). When the reply says it was cut to
//     keep to its size, the page says so in words (UI-03).
// If the tree cannot be read, this section shows the read message and the rest of the page still shows.
import { OrganisationChart, type ChartNode } from "../../shared/families/people-directory/OrganisationChart";
import { ReadStateView } from "./ReadStateView";
import type { TreeView } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { recordPathOf } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { useRegisterRead } from "./useRegisterRead";

const organisationPathOf = (id: string) => recordPathOf("organisation", id);

/** The reply as one tree: the top ancestor holds the next one down, and the last holds the organisation with its units. */
function chartOf(tree: TreeView): ChartNode {
  // The contract's reference may be null (a hidden parent elsewhere); an ancestor in a tree never is.
  const ancestors = tree.ancestors.filter((entry): entry is { id: string; name: string } => entry !== null);
  return ancestors.reduceRight<ChartNode>((below, ancestor) => ({ id: ancestor.id, name: ancestor.name, children: [below] }), tree.descendants);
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
            <OrganisationChart tree={chartOf(tree)} selectedId={tree.descendants.id} pathOf={organisationPathOf} />
            {tree.truncated && <p data-testid="tree-truncated">{REGISTER_WORDS.treeTruncated}</p>}
          </>
        )}
      </ReadStateView>
    </section>
  );
}
