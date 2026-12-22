// F-030 T032 (FR-009, FR-010, NFR-UX-04; contracts/briefing-page-ui.md section 5): one numbered citation. As a button it selects the source
// so a side panel can show it. With `showSource` it is the source itself: its title, kind and level in words, and **Open source** only
// where the record has a page, else the words "No page yet". Text is shown as text, never as markup.
import { InAppLink } from "../components/InAppLink";
import "./doc-parts.css";

export interface CitationView {
  number: number;
  /** The kind of record, as the service names it. */
  table: string;
  title: string;
  /** The in-app path of the record's page; absent where there is none. */
  link?: string;
  noPageYet: boolean;
}

interface CitationLinkProps {
  citation: CitationView;
  /** Called when the number is chosen. */
  onSelect?: (citation: CitationView) => void;
  /** True once the number is the selected one. */
  selected?: boolean;
  /** Show the source in full (title, kind and where to open it) instead of just the number. */
  showSource?: boolean;
}

export function CitationLink({ citation, onSelect, selected = false, showSource = false }: CitationLinkProps) {
  if (!showSource) {
    return (
      <button type="button" className="citation-number" aria-pressed={selected} aria-label={`Source ${citation.number}: ${citation.title}`} onClick={() => onSelect?.(citation)}>
        [{citation.number}]
      </button>
    );
  }
  return (
    <div className="citation-source">
      <span className="citation-source-name">{citation.number}. {citation.title}</span>
      <span className="citation-source-kind"> ({citation.table.replace(/-/g, " ")})</span>
      {citation.link !== undefined && !citation.noPageYet
        ? <InAppLink path={citation.link} accessibleName={`Open source: ${citation.title}`}>Open source</InAppLink>
        : <span className="citation-no-page">No page yet</span>}
    </div>
  );
}
