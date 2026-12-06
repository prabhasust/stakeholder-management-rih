// The organisation chart as a list (F-050 FR-025; UI-43): a WAI-ARIA tree with the same nodes in the same order as the chart.
// Down and up move, right opens a node (or moves into it when it is open), left closes a node (or moves to its parent),
// Enter selects. Only one item is in the tab order; the arrow keys move it.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { VisibleNode } from "./org-chart-model";
import "../../components/primitives.css";

interface OrgChartListProps {
  nodes: readonly VisibleNode[];
  selectedId: string;
  open: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
}

export function OrgChartList({ nodes, selectedId, open, onToggle, onSelect }: OrgChartListProps) {
  const [tabStopId, setTabStopId] = useState(selectedId);
  const tree = useRef<HTMLDivElement>(null);
  // A new object on every key that moves focus, so the effect below runs even when the item is the one already in the tab order.
  const [focusRequest, setFocusRequest] = useState<{ id: string } | null>(null);

  // Moves focus once the item is drawn: opening a node may add the item that is to take it.
  useEffect(() => {
    if (focusRequest === null) return;
    tree.current?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(focusRequest.id)}"]`)?.focus();
  }, [focusRequest]);

  function moveTo(id: string | undefined) {
    if (id === undefined) return;
    setTabStopId(id);
    setFocusRequest({ id });
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>, index: number) {
    const { node, parentId } = nodes[index];
    const hasChildren = node.children.length > 0;
    const isOpen = open.has(node.id);
    switch (event.key) {
      case "ArrowDown": moveTo(nodes[index + 1]?.node.id); break;
      case "ArrowUp": moveTo(nodes[index - 1]?.node.id); break;
      case "Home": moveTo(nodes[0]?.node.id); break;
      case "End": moveTo(nodes[nodes.length - 1]?.node.id); break;
      case "ArrowRight":
        if (hasChildren && !isOpen) onToggle(node.id);
        else if (hasChildren) moveTo(node.children[0].id);
        break;
      case "ArrowLeft":
        if (hasChildren && isOpen) onToggle(node.id);
        else moveTo(parentId ?? undefined);
        break;
      case "Enter": onSelect(node.id); break;
      default: return;
    }
    event.preventDefault();
  }

  return (
    <div role="tree" aria-label="Organisation chart as a list" ref={tree} className="org-list">
      {nodes.map(({ node, level }, index) => (
        <div
          key={node.id}
          role="treeitem"
          aria-label={node.name}
          aria-level={level + 1}
          aria-expanded={node.children.length > 0 ? open.has(node.id) : undefined}
          aria-current={node.id === selectedId ? "true" : undefined}
          data-node-id={node.id}
          tabIndex={node.id === tabStopId ? 0 : -1}
          className={node.id === selectedId ? "org-list-item org-node-selected" : "org-list-item"}
          style={{ "--size-depth": level } as CSSProperties}
          onFocus={() => setTabStopId(node.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
        >
          {node.name}
        </div>
      ))}
    </div>
  );
}
