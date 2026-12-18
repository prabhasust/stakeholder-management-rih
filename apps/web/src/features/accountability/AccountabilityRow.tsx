// F-026 T034 (FR-001, FR-003, FR-008, FR-013, F-021 FR-023; contracts/accountability-screens-ui.md UI-03): one row of the
// view, from F-050 and F-051 parts only. Type, status and the due mark are each an icon and a word, never colour alone.
// A commitment or risk row links to its page; an issue row is plain text until F-022 registers an issues page.
import { Avatar } from "../../shared/components/Avatar";
import { InAppLink } from "../../shared/components/InAppLink";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { StatusPill } from "../../shared/components/StatusPill";
import { workStatusTone } from "../../shared/components/status-tones";
import { IconTile } from "../../shared/theme-components/IconTile";
import { KINDS } from "../../shared/theme-components/Card";
import { dueDateWords, dueMarkOf, statusShown, type CommitmentStatus } from "../commitments/commitment-display";
import type { AccountabilityRowData } from "./accountability-client";
import { ACCOUNTABILITY_WORDS } from "./accountability-messages";
import { itemPathOf } from "./accountability-paths";
import "../../shared/records/records.css";
import "../register/register.css";

/** The status pill: a commitment as F-021 shows it; a risk or an issue its stored word, first letter upper case. */
export function ItemStatus({ row }: { row: AccountabilityRowData }) {
  if (row.type === "commitment") {
    const shown = statusShown(row.status as CommitmentStatus);
    return <StatusPill tone={shown.tone} word={shown.word} />;
  }
  const word = row.status === "" ? row.status : `${row.status[0].toUpperCase()}${row.status.slice(1)}`;
  return <StatusPill tone={workStatusTone(row.status)} word={word} />;
}

/** The sensitivity badge, icon and word, on a restricted or sensitive item; a general item has none (FR-012). */
export function ItemSensitivity({ row }: { row: AccountabilityRowData }) {
  return row.sensitivity === "general" ? null : <SensitivityBadge level={row.sensitivity} />;
}

/** The due date in words, or "No due date", with "Overdue" or "Due soon" beside it when it applies (FR-003). */
export function ItemDue({ row }: { row: AccountabilityRowData }) {
  const mark = dueMarkOf(row.dueState);
  return (
    <span className="register-marks">
      <span>{row.dueDate === null ? ACCOUNTABILITY_WORDS.noDueDate : dueDateWords(row.dueDate)}</span>
      {mark !== null && <StatusPill tone={mark.tone} word={mark.word} />}
    </span>
  );
}

/** The type's icon and word, then the title: a link when the item has a page to open. */
export function ItemName({ row }: { row: AccountabilityRowData }) {
  const path = itemPathOf(row.type, row.id);
  return (
    <span className="accountability-name">
      <IconTile icon={KINDS[row.type].icon} />
      {/* The type word and the title wrap together, so a long title never pushes the word out of line with the tile. */}
      <span className="accountability-title">
        <span className="kind-chip">{KINDS[row.type].word}</span>
        {path === undefined ? <span>{row.title}</span> : <InAppLink path={path}>{row.title}</InAppLink>}
      </span>
    </span>
  );
}

/** The owner's initials and name, or "No owner". */
export function ItemOwner({ row }: { row: AccountabilityRowData }) {
  if (row.owner === null) return <span>{ACCOUNTABILITY_WORDS.noOwner}</span>;
  return (
    <span className="accountability-owner-name">
      <Avatar name={row.owner.displayName} besideName />
      <span>{row.owner.displayName}</span>
    </span>
  );
}

export function AccountabilityRow({ row }: { row: AccountabilityRowData }) {
  return (
    <tr data-testid="accountability-row" data-item-id={row.id} data-type={row.type}>
      <th scope="row"><ItemName row={row} /></th>
      <td><ItemOwner row={row} /></td>
      <td><ItemDue row={row} /></td>
      <td><span className="register-marks"><ItemStatus row={row} /><ItemSensitivity row={row} /></span></td>
    </tr>
  );
}

/** A table of rows, with its own label (an owner group, a pinned group or a board column). */
export function AccountabilityTable({ rows, label }: { rows: readonly AccountabilityRowData[]; label: string }) {
  return (
    <div className="list-table-wrap">
      <table className="list-table accountability-table" aria-label={label}>
        {/* Fixed shares, so the columns of every table on the page line up under each other. */}
        <colgroup>
          <col className="accountability-col-item" />
          <col className="accountability-col-owner" />
          <col className="accountability-col-due" />
          <col className="accountability-col-status" />
        </colgroup>
        <thead>
          <tr>{["Item", "Owner", "Due", "Status"].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr>
        </thead>
        <tbody>{rows.map((row) => <AccountabilityRow key={row.id} row={row} />)}</tbody>
      </table>
    </div>
  );
}
