// The organisation chart (F-050 FR-025, FR-028; UI-43; TS-13): the organisations as nested boxes drawn with HTML and CSS, no
// chart library. The top node is open and every node below it starts closed. The chart zooms in, out and resets by a fixed
// step. The selected node is marked by an outline, bold text and aria-current (never by colour alone). "Path to the top" lists
// the way from the top to the selected node. "Show as list" gives the same nodes as a tree you can use with the arrow keys,
// and a screen narrower than 768 CSS pixels opens in that list. It draws only the nodes it is given: a level the user may not
// see is not in the tree, so there is no gap and no count of what is missing.
import { useState, type CSSProperties } from "react";
import { InAppLink } from "../../components/InAppLink";
import { OrgChartList } from "./OrgChartList";
import { pathTo, visibleNodes, type ChartNode } from "./org-chart-model";
import "../../components/primitives.css";

export type { ChartNode };

/** How much one press of zoom changes the scale, and how far it may go either way. */
const ZOOM_STEP = 0.25;
const ZOOM_LEAST = 0.5;
const ZOOM_MOST = 3;
/** Below this many CSS pixels the chart opens as a list (FR-025). */
const NARROW_BELOW = 768;
const NARROW_QUERY = `(max-width: ${NARROW_BELOW - 1}px)`;

interface OrganisationChartProps {
  tree: ChartNode;
  selectedId: string;
  /** The page of an organisation. When given, a node other than the one being shown gets an "Open" link to its page, with the preview card. */
  pathOf?: (id: string) => string;
}

function startsNarrow(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(NARROW_QUERY).matches;
}

/** One box and, when it is open, the boxes of its children below it. */
function ChartBranch({ node, open, selectedId, onToggle, onSelect }: {
  node: ChartNode; open: ReadonlySet<string>; selectedId: string; onToggle: (id: string) => void; onSelect: (id: string) => void;
}) {
  const isOpen = open.has(node.id);
  const isSelected = node.id === selectedId;
  return (
    <li className="org-branch">
      <div className="org-node">
        {node.children.length > 0 && (
          <button type="button" className="org-node-toggle" aria-expanded={isOpen} aria-label={`${isOpen ? "Collapse" : "Expand"} ${node.name}`} onClick={() => onToggle(node.id)}>
            {isOpen ? "−" : "+"}
          </button>
        )}
        <button
          type="button"
          className={isSelected ? "org-node-select org-node-selected" : "org-node-select"}
          aria-current={isSelected ? "true" : undefined}
          onClick={() => onSelect(node.id)}
        >
          {node.name}
        </button>
      </div>
      {isOpen && node.children.length > 0 && (
        <ul className="org-children">
          {node.children.map((child) => <ChartBranch key={child.id} node={child} open={open} selectedId={selectedId} onToggle={onToggle} onSelect={onSelect} />)}
        </ul>
      )}
    </li>
  );
}

export function OrganisationChart({ tree, selectedId: firstSelectedId, pathOf }: OrganisationChartProps) {
  // The top is open, and so is each node on the way down to the selected one, so the selected node is in view; the rest start closed.
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set([tree.id, ...pathTo(tree, firstSelectedId).slice(0, -1).map((node) => node.id)]));
  const [selectedId, setSelectedId] = useState(firstSelectedId);
  const [scale, setScale] = useState(1);
  const [asList, setAsList] = useState(startsNarrow);

  function toggle(id: string) {
    setOpen((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const path = pathTo(tree, selectedId);

  return (
    <div className="org-chart-area">
      <div role="toolbar" aria-label="Organisation chart" className="org-toolbar">
        {!asList && (
          <>
            <button type="button" className="button-secondary" onClick={() => setScale((now) => Math.min(ZOOM_MOST, now + ZOOM_STEP))}>Zoom in</button>
            <button type="button" className="button-secondary" onClick={() => setScale((now) => Math.max(ZOOM_LEAST, now - ZOOM_STEP))}>Zoom out</button>
            <button type="button" className="button-secondary" onClick={() => setScale(1)}>Reset</button>
          </>
        )}
        <button type="button" className="button-secondary" onClick={() => setAsList(!asList)}>{asList ? "Show as chart" : "Show as list"}</button>
      </div>
      <nav aria-label="Path to the top">
        <ol className="org-path">
          {path.map((node) => <li key={node.id}>{node.name}</li>)}
        </ol>
      </nav>
      {pathOf !== undefined && selectedId !== firstSelectedId && path.length > 0 && (
        <p>
          <InAppLink path={pathOf(selectedId)} previewOf={{ kind: "organisation", id: selectedId }}>{`Open ${path[path.length - 1].name}`}</InAppLink>
        </p>
      )}
      {asList ? (
        <OrgChartList nodes={visibleNodes(tree, open)} selectedId={selectedId} open={open} onToggle={toggle} onSelect={setSelectedId} />
      ) : (
        <div className="org-chart" data-testid="org-chart" data-scale={scale} style={{ "--size-chart-scale": scale } as CSSProperties}>
          <ul className="org-children org-root">
            <ChartBranch node={tree} open={open} selectedId={selectedId} onToggle={toggle} onSelect={setSelectedId} />
          </ul>
        </div>
      )}
    </div>
  );
}
