// The linked records of a person or an organisation (F-014 FR-003, FR-004; UI-02, UI-03): Commitments, Issues and
// Risks with their title, stored status and date, and Documents with title, document type and document date. A title
// F-006 masks shows "Hidden". The stored status is shown; only the risks list offers an "open" filter (F-023).
// ASSUMPTION (implementation-notes T017): issue and risk titles are text, not links, until the features that own them
// build their record pages. A document's title opens its page (F-024 CR-F024-06).
import { useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { MASKED_FIELD_WORD } from "../../shared/components/MaskedValue";
import { formatDate } from "../../shared/format/date-time";
import { documentPagePathOf } from "../documents/document-paths";
import { issueTypeWords } from "../issues/issue-words";
import { LinkedCommitments } from "./LinkedCommitments";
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
  const typeWords = record.table === "issue" ? issueTypeWords(record.issueType) : undefined;
  return (
    <li data-linked-id={record.id}>
      {record.table === "document" && record.driveId && record.driveItemId && record.title !== null
        ? <InAppLink path={documentPagePathOf(record.driveId, record.driveItemId)}>{title}</InAppLink>
        : <span>{title}</span>}
      {typeWords !== undefined && <span className="chip" data-testid="issue-type-chip"> {typeWords}</span>}
      {facts.filter((fact) => fact !== "").map((fact) => <span key={fact}> · {fact}</span>)}
      {/* F-022 CR-F022-05: a state of play F-006 masks (null) shows the "Hidden" word, never an empty gap. */}
      {record.table === "issue" && <p data-testid="issue-state-of-play">{record.stateOfPlay ?? MASKED_FIELD_WORD}</p>}
    </li>
  );
}

function LinkedList({ records, empty }: { records: readonly LinkedRecord[]; empty: string }) {
  if (records.length === 0) return <p>{empty}</p>;
  return <ul>{records.map((record) => <LinkedItem key={record.id} record={record} />)}</ul>;
}

/** The risks list can be narrowed to the open ones (F-023 FR-018): for a risk, "open" is its stored status. */
function LinkedRisks({ risks, empty }: { risks: readonly LinkedRecord[]; empty: string }) {
  const [openOnly, setOpenOnly] = useState(false);
  if (risks.length === 0) return <p>{empty}</p>;
  return (
    <>
      <label>
        <input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} /> Open risks only
      </label>
      <LinkedList records={openOnly ? risks.filter((risk) => risk.status === "open") : risks} empty="No open risks are linked." />
    </>
  );
}

export function LinkedRecordsSection({ linked }: { linked: LinkedLists }) {
  return (
    <>
      {SECTIONS.map((section) => (
        <section key={section.list} data-testid={`linked-${section.list}`}>
          <h3>{section.heading}</h3>
          {section.list === "risks" && <LinkedRisks risks={linked.risks} empty={section.empty} />}
          {/* F-021 (CR-F021-03): a commitment links to its page and shows its status, due date and overdue mark. */}
          {section.list === "commitments" && <LinkedCommitments commitments={linked.commitments} />}
          {section.list !== "risks" && section.list !== "commitments" && <LinkedList records={linked[section.list]} empty={section.empty} />}
        </section>
      ))}
      {linked.more === true && <p>Only the first 100 of each are shown.</p>}
    </>
  );
}
