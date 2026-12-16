// F-030 T033 (FR-009, FR-010, FR-013, FR-031, NFR-UX-04; contracts/briefing-page-ui.md section 3 "Document"): the briefing as a document.
// Each section is an h2; each line is a list item with its label word ("From records", "AI draft", "AI, confirmed"), so no state is by
// colour alone. Every word of a line is drawn as text, never as markup, and the only links are in the side panel's Open source.
// The page shows the service's state of each line and decides nothing about it (invariant 2).
import { useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { Callout } from "../../shared/theme-components/Callout";
import { AiDraftRow } from "../../shared/theme-components/AiDraftRow";
import { CitationLink, type CitationView } from "../../shared/theme-components/CitationLink";
import type { BriefingCitation, BriefingLine, BriefingPack, BriefingSection } from "./api/briefing-client";
import { BRIEFING_MESSAGES, NOTICE_MESSAGE, SECTION_TITLES } from "./briefing-messages";

/** The id of a section's heading, which the section list and the Evidence buttons move focus to. */
export const sectionHeadingId = (sectionId: string): string => `brief-section-${sectionId}`;

export interface DocumentActions {
  onSelect: (citation: BriefingCitation) => void;
  selectedNumber: number | undefined;
  busy: boolean;
  onConfirm: (lineId: string) => void;
  onRemove: (lineId: string) => void;
  onSaveEdit: (lineId: string, text: string) => void;
}

const asView = (citation: BriefingCitation): CitationView => citation;

function Citations({ line, actions }: { line: BriefingLine; actions: DocumentActions }) {
  return (
    <span className="briefing-citations">
      {line.citations.map((citation) => (
        <CitationLink key={citation.number} citation={asView(citation)} selected={actions.selectedNumber === citation.number} onSelect={() => actions.onSelect(citation)} />
      ))}
    </span>
  );
}

function AiLine({ line, actions }: { line: BriefingLine; actions: DocumentActions }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(line.text);
  if (editing) {
    const valid = text.trim().length >= 1 && text.length <= 2000;
    return (
      <li className="briefing-line briefing-line-editing" data-line-id={line.lineId}>
        <label htmlFor={`edit-${line.lineId}`}>Edit AI statement</label>
        <textarea id={`edit-${line.lineId}`} value={text} maxLength={2000} rows={4} onChange={(event) => setText(event.target.value)} />
        <div className="briefing-line-actions">
          <SecondaryButton label="Save" name="Save AI statement" disabled={!valid || actions.busy} onClick={() => { actions.onSaveEdit(line.lineId, text); setEditing(false); }} />
          <SecondaryButton label="Cancel" name="Cancel editing" onClick={() => { setText(line.text); setEditing(false); }} />
        </div>
      </li>
    );
  }
  return (
    <AiDraftRow
      text={line.text} state={line.state ?? "ai-draft"} busy={actions.busy} citations={<Citations line={line} actions={actions} />}
      onConfirm={() => actions.onConfirm(line.lineId)} onEdit={() => setEditing(true)} onRemove={() => actions.onRemove(line.lineId)}
    />
  );
}

function RecordLine({ line, actions }: { line: BriefingLine; actions: DocumentActions }) {
  return (
    <li className="briefing-line" data-line-id={line.lineId} data-kind="from-records">
      <span className="briefing-line-label">From records</span>{" "}
      {line.marker === "unverified" && <span className="briefing-unverified">Unverified </span>}
      {line.pointKind !== undefined && <span className="briefing-point">Point to note: </span>}
      {line.text} <Citations line={line} actions={actions} />
    </li>
  );
}

/** Open commitments as a table; "Overdue" is a word, never colour alone. */
function CommitmentsTable({ lines, actions }: { lines: BriefingLine[]; actions: DocumentActions }) {
  return (
    <table className="briefing-table">
      <caption className="briefing-table-caption">Open commitments, from records</caption>
      <thead><tr><th scope="col">Title</th><th scope="col">Owner</th><th scope="col">Due</th><th scope="col">Overdue</th><th scope="col">Sources</th></tr></thead>
      <tbody>
        {lines.map((line) => (
          <tr key={line.lineId} data-line-id={line.lineId}>
            <td>{line.table?.title ?? line.text}</td>
            <td>{line.table?.owner ?? ""}</td>
            <td>{line.table?.dueDate ?? ""}</td>
            <td>{line.table?.overdue === true ? "Overdue" : "No"}</td>
            <td><Citations line={line} actions={actions} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Section({ section, actions }: { section: BriefingSection; actions: DocumentActions }) {
  const headingId = sectionHeadingId(section.id);
  const tableLines = section.id === "open-commitments" ? section.lines.filter((line) => line.table !== undefined) : [];
  const otherLines = section.lines.filter((line) => !tableLines.includes(line));
  return (
    <section aria-labelledby={headingId} className="briefing-section" data-section={section.id}>
      <h2 id={headingId} tabIndex={-1}>{SECTION_TITLES[section.id]}</h2>
      {section.noneRecorded && <p className="briefing-none">None recorded</p>}
      {tableLines.length > 0 && <CommitmentsTable lines={tableLines} actions={actions} />}
      {otherLines.length > 0 && (
        <ul className="briefing-lines">
          {otherLines.map((line) => line.kind === "ai" ? <AiLine key={line.lineId} line={line} actions={actions} /> : <RecordLine key={line.lineId} line={line} actions={actions} />)}
        </ul>
      )}
      {section.notShown > 0 && <p className="briefing-not-shown">{section.notShown} more {section.notShown === 1 ? "line is" : "lines are"} not shown.</p>}
    </section>
  );
}

/** The fixed words of each notice, in the order the pack lists them. A notice the page has no words for is not shown. */
export function Notices({ notices }: { notices: BriefingPack["notices"] }) {
  const shown = notices.filter((notice) => NOTICE_MESSAGE[notice] !== undefined);
  if (shown.length === 0) return null;
  return (
    <div role="status" className="briefing-notices" data-testid="briefing-notices">
      {shown.map((notice) => <Callout key={notice} tone="info">{BRIEFING_MESSAGES[NOTICE_MESSAGE[notice]]}</Callout>)}
    </div>
  );
}

export function PackDocument({ pack, actions }: { pack: BriefingPack; actions: DocumentActions }) {
  return (
    <div role="document" className="briefing-document" data-testid="briefing-document">
      <h2 className="briefing-subject">{pack.subject.title}</h2>
      <Notices notices={pack.notices} />
      {pack.sections.map((section) => <Section key={section.id} section={section} actions={actions} />)}
    </div>
  );
}
