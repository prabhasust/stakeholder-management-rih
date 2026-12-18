// A commitment's history (F-021 FR-007, FR-009; UI-02 S-3): changes to the due date, the owner and the status, newest first,
// each with who made it, when, the earlier and the new value and, for a close or a cancel, the note given. A note the viewer
// may not read is "Hidden"; an owner the viewer may not see was already named "Hidden" by the backend.
import { MaskedValue } from "../../shared/components/MaskedValue";
import { formatDateTime } from "../../shared/format/date-time";
import { Card } from "../../shared/theme-components/Card";
import type { CommitmentRecordView } from "./commitment-client";
import { dueDateWords, statusShown, type CommitmentStatus } from "./commitment-display";
import "./commitments.css";

type Line = CommitmentRecordView["history"][number];
const FIELD_WORDS = { "due-date": "Due date", owner: "Owner", status: "Status" } as const;

/** A stored value as the screen words it: dates as dates, statuses as their words, an owner as the name the backend sent. */
function valueWords(field: Line["field"], value: string | null | undefined): string {
  if (value === null || value === undefined) return "None";
  if (field === "due-date") return dueDateWords(value);
  if (field === "status") return statusShown(value as CommitmentStatus).word;
  return value;
}

export function CommitmentHistory({ commitment }: { commitment: CommitmentRecordView }) {
  const noteMasked = commitment.maskedFields.includes("historyClosureNote");
  return (
    <Card title={`History (${commitment.counts.history})`} testId="commitment-history-card">
      {commitment.history.length === 0 ? <p>None yet.</p> : (
        <ol className="commitment-history">
          {commitment.history.map((line, index) => (
            <li key={`${line.field}-${line.actedOn}-${index}`} data-testid="commitment-history-line">
              <span className="commitment-name">{`${FIELD_WORDS[line.field]}: ${valueWords(line.field, line.fromValue)} to ${valueWords(line.field, line.toValue)}`}</span>
              <span>{`${line.actedBy.displayName}, ${formatDateTime(line.actedOn)}`}</span>
              {line.closureNote !== null && line.closureNote !== undefined && <span>{`Note: ${line.closureNote}`}</span>}
              {line.closureNote == null && noteMasked && line.field === "status" && (line.toValue === "done" || line.toValue === "cancelled") && <MaskedValue />}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
