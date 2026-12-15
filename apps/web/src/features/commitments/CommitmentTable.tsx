// The commitments table (F-021 FR-012, FR-017, UI-02 S-1): one row for each commitment the user may open, its title a link to
// the commitment's page. The status and the due mark are each an icon and a word (NFR-UX-04). There is no inline editing,
// no quick-view drawer and no sortable column heading: the order is the list's own (FR-022).
// Owner, 15 Dec 2026: each group is its own table, so the columns take fixed shares of the width (`colgroup`) and line up from
// one group to the next. The owner shows with their initials, as on Home.
import { Avatar } from "../../shared/components/Avatar";
import { InAppLink } from "../../shared/components/InAppLink";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { StatusPill } from "../../shared/components/StatusPill";
import { IconTile } from "../../shared/theme-components/IconTile";
import type { CommitmentRow } from "./commitment-client";
import { dueDateWords, dueMarkOf, statusShown, type CommitmentStatus, type DueState } from "./commitment-display";
import { commitmentPathOf } from "./commitment-paths";
import "../register/register.css";
import "./commitments.css";

const MADE_BY_WORDS = { client: "Client", stakeholder: "Stakeholder" } as const;
/** The columns, in order; the stylesheet gives each its share of the width. */
const COLUMNS = ["title", "made-by", "owner", "due", "status"] as const;

/** A due date with its mark ("Overdue" or "Due soon") beside it when it has one. */
export function DueCell({ dueDate, dueState }: { dueDate: string; dueState: DueState }) {
  const mark = dueMarkOf(dueState);
  return (
    <span className="commitment-due">
      <span>{dueDateWords(dueDate)}</span>
      {mark !== null && <StatusPill tone={mark.tone} word={mark.word} />}
    </span>
  );
}

export function StatusCell({ status }: { status: string }) {
  const shown = statusShown(status as CommitmentStatus);
  return <StatusPill tone={shown.tone} word={shown.word} />;
}

function Row({ commitment }: { commitment: CommitmentRow }) {
  return (
    <tr data-commitment-id={commitment.id} data-due-state={commitment.dueState}>
      <th scope="row">
        <span className="commitment-name">
          <IconTile icon="commitments" />
          <span className="commitment-title">
            <InAppLink path={commitmentPathOf(commitment.id)}>{commitment.title}</InAppLink>
            {commitment.sensitivity !== "general" && <span className="commitment-level"><SensitivityBadge level={commitment.sensitivity} /></span>}
          </span>
        </span>
      </th>
      <td>{MADE_BY_WORDS[commitment.madeBy]}</td>
      <td><span className="commitment-owner"><Avatar name={commitment.owner.displayName} besideName />{commitment.owner.displayName}</span></td>
      <td><DueCell dueDate={commitment.dueDate} dueState={commitment.dueState} /></td>
      <td><StatusCell status={commitment.status} /></td>
    </tr>
  );
}

export function CommitmentTable({ rows, label }: { rows: readonly CommitmentRow[]; label: string }) {
  return (
    <div className="list-table-wrap">
      <table data-testid="commitment-table" aria-label={label} className="list-table register-table commitment-table">
        <colgroup>
          {COLUMNS.map((column) => <col key={column} className={`commitment-col-${column}`} />)}
        </colgroup>
        <thead>
          <tr>{["Title", "Made by", "Owner", "Due", "Status"].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr>
        </thead>
        <tbody>{rows.map((each) => <Row key={each.id} commitment={each} />)}</tbody>
      </table>
    </div>
  );
}
