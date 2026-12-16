// F-030 T032 (FR-009, FR-031; contracts/briefing-page-ui.md section 5): the list of a document's sections, each a link to its heading with
// the count of its lines. It is for any long document (a briefing now, others later). A click moves focus to the heading and leaves the
// address alone, so no fragment is added to the page's route.
import "./doc-parts.css";

export interface DocSection {
  /** The id of the section's heading element in the document. */
  id: string;
  title: string;
  /** Lines in the section, shown after the title. */
  count: number;
}

export function DocSectionNav({ label, sections }: { label: string; sections: readonly DocSection[] }) {
  const goTo = (id: string) => {
    const heading = document.getElementById(id);
    if (heading === null) return;
    heading.scrollIntoView?.({ block: "start" });
    heading.focus();
  };
  return (
    <nav aria-label={label} className="doc-section-nav">
      <h2 className="doc-section-nav-title">{label}</h2>
      <ol>
        {sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`} onClick={(event) => { event.preventDefault(); goTo(section.id); }}>
              {section.title}
            </a>
            <span className="doc-section-count"> ({section.count})</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
