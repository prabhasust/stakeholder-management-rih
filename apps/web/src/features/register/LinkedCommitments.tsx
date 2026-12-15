// The commitments linked to a person or an organisation (F-021 FR-026, CR-F021-03; UI-02 "Additions to other features' screens"):
// each with its title (a link to the commitment's page), status pill and due date, and for an open one past its due date the
// overdue icon and word. "Open commitments only" (Open and In progress) is on by default. The register's reply holds the stored
// status and the due date and no due state (its contract allows none), so the mark is worked out here with the shared rules
// package, the same one the backend uses, on today's Canberra date.
import { useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { MASKED_FIELD_WORD } from "../../shared/components/MaskedValue";
import { StatusPill } from "../../shared/components/StatusPill";
import { canberraDateOf, dueState, type CommitmentStatusValue } from "../../../../../packages/commitment-rules";
import { dueDateWords, dueMarkOf, statusShown, type CommitmentStatus } from "../commitments/commitment-display";
import { commitmentPathOf } from "../commitments/commitment-paths";
import type { LinkedRecord } from "./register-client";

const OPEN: readonly string[] = ["open", "in-progress"];
const isStatus = (value: unknown): value is CommitmentStatus => value === "open" || value === "in-progress" || value === "done" || value === "cancelled";

function Row({ record, today }: { record: LinkedRecord; today: string }) {
  const status = isStatus(record.status) ? record.status : "open";
  const shown = statusShown(status);
  const mark = record.date === null || record.date === undefined ? null : dueMarkOf(dueState({ dueDate: record.date, status: status as CommitmentStatusValue }, today));
  return (
    <li data-linked-id={record.id} data-testid="linked-commitment">
      {record.title === null
        ? <span>{MASKED_FIELD_WORD}</span>
        : <InAppLink path={commitmentPathOf(record.id)}>{record.title}</InAppLink>}
      <StatusPill tone={shown.tone} word={shown.word} />
      {record.date !== null && record.date !== undefined && <span>{` Due ${dueDateWords(record.date)}`}</span>}
      {mark !== null && mark.word === "Overdue" && <StatusPill tone={mark.tone} word={mark.word} />}
    </li>
  );
}

export function LinkedCommitments({ commitments }: { commitments: readonly LinkedRecord[] }) {
  const [openOnly, setOpenOnly] = useState(true);
  const today = canberraDateOf(new Date());
  if (commitments.length === 0) return <p>No commitments are linked.</p>;
  const shown = openOnly ? commitments.filter((record) => OPEN.includes(String(record.status))) : commitments;
  return (
    <>
      <label>
        <input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} /> Open commitments only
      </label>
      {shown.length === 0
        ? <p>No open commitments are linked.</p>
        : <ul>{shown.map((record) => <Row key={record.id} record={record} today={today} />)}</ul>}
    </>
  );
}
