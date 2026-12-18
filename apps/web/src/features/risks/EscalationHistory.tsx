// Every escalation of a risk and every clearing, newest first (F-023 FR-008, FR-011; UI-02). A clearing keeps its
// note; where the description is hidden from the user, so is the note.
import { MaskedValue } from "../../shared/components/MaskedValue";
import { formatDate } from "../../shared/format/date-time";
import { Card } from "../../shared/theme-components/Card";
import type { EscalationEntry, RiskRecordView } from "./risk-client";
import { LEVEL_WORDS, RISK_WORDS } from "./risk-messages";

function entryWords(entry: EscalationEntry): string {
  const level = LEVEL_WORDS[entry.level];
  const what = entry.entryType === "set" ? `Escalated to ${level}` : `Escalation to ${level} cleared`;
  return `${what} by ${entry.by.displayName} on ${formatDate(entry.on)}`;
}

export function EscalationHistory({ risk }: { risk: RiskRecordView }) {
  const noteHidden = risk.maskedFields.includes("note");
  return (
    <Card title={`Escalation history (${risk.counts.history})`} testId="risk-history-card">
      {risk.history.length === 0 ? <p className="risk-text">{RISK_WORDS.noneYet}</p> : (
        <ol className="risk-list">
          {risk.history.map((entry) => (
            <li key={`${entry.entryType} ${entry.on}`}>
              <span className="risk-entry">
                <span>{entryWords(entry)}</span>
                {entry.entryType === "clear" && (noteHidden ? <MaskedValue /> : <span className="risk-text">{entry.note}</span>)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
