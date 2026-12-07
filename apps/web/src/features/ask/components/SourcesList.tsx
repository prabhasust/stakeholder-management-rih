// The sources of one answer (F-028 FR-005; ask-pane-ui.md §2). Each title and link is exactly as the backend sent it:
// the hub's own read of the source, never the assistant's text. These are the only links in the pane.
import { InAppLink } from "../../../shared/components/InAppLink";
import type { PaneSource } from "../pane-reply";

export function SourcesList({ sources }: { sources: readonly PaneSource[] }) {
  return (
    <ul className="ask-sources" aria-label="Sources">
      {sources.map((source) => (
        <li key={`${source.link}|${source.title}`}>
          <InAppLink path={source.link} testId="ask-source" className="ask-source-chip">{source.title}</InAppLink>
        </li>
      ))}
    </ul>
  );
}
