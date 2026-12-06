// The linked records of a person or an organisation (F-014 FR-003, FR-004; UI-02, UI-03): Commitments, Issues and
// Risks with their title, stored status and date, and Documents with title, document type and document date. A title
// F-006 masks shows "Hidden". No "open" filter is applied: the stored status is shown.
// ASSUMPTION (implementation-notes T017): the titles are text, not links, until the features that own commitments,
// issues, risks and documents build their record pages; a link now would open "page not found".
import { MASKED_FIELD_WORD } from "../../shared/components/MaskedValue";
import { formatDate } from "../../shared/format/date-time";
import type { LinkedLists, LinkedRecord } from "./register-client";

const SECTIONS: ReadonlyArray<{ list: "commitments" | "issues" | "risks" | "documents"; heading: string; empty: string }> = [
  { list: "commitments", heading: "Commitments", empty: "No commitments are linked." },
  { list: "issues", heading: "Issues", empty: "No issues are linked." },
  { list: "risks", heading: "Risks", empty: "No risks are linked." },
  { list: "documents", heading: "Documents", empty: "No documents are linked." },
];

const dateWords = (date: string | null | undefined) => (date ? formatDate(date) : "");

function LinkedItem({ record }: { record: LinkedRecord }) {
  const title = record.title ?? MASKED_FIELD_WORD;
  const facts = record.table === "document"
    ? [record.documentType ?? "", dateWords(record.documentDate)]
    : [record.status ?? "", dateWords(record.date)];
  return (
    <li data-linked-id={record.id}>
      <span>{title}</span>
      {facts.filter((fact) => fact !== "").map((fact) => <span key={fact}> · {fact}</span>)}
    </li>
  );
}

export function LinkedRecordsSection({ linked }: { linked: LinkedLists }) {
  return (
    <>
      {SECTIONS.map((section) => (
        <section key={section.list} data-testid={`linked-${section.list}`}>
          <h3>{section.heading}</h3>
          {linked[section.list].length === 0
            ? <p>{section.empty}</p>
            : <ul>{linked[section.list].map((record) => <LinkedItem key={record.id} record={record} />)}</ul>}
        </section>
      ))}
      {linked.more === true && <p>Only the first 100 of each are shown.</p>}
    </>
  );
}
