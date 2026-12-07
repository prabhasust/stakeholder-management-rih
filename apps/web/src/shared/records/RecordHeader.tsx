// The record page's header (F-013 FR-016, FR-018, FR-037; design reference §5): initials, the record's name (shortened
// when long, full on focus and for a screen reader), its type, its status as icon and word, at most four key facts, and
// for a Sensitive or Ministerial – restricted record the sensitivity badge with its lock.
import { SensitivityBadge, type SensitivityLevel } from "../components/SensitivityBadge";
import { StatusChip, type StatusTone } from "../components/StatusChip";
import { TruncatedText } from "../components/TruncatedText";
import { FieldValue, type FieldKind } from "./FieldValue";
import type { RecordView } from "./records-client";

/** The most facts a header shows (FR-016). */
export const MOST_HEADER_FACTS = 4;
/** How much of a name fits the header before it is shortened. */
const NAME_PLACE = 80;

export interface HeaderFact {
  field: string;
  label: string;
  kind?: FieldKind;
}

// Status words as the pack stores them, to the tone that colours the pill. Any other word is shown as steady.
const STATUS_TONES: Record<string, StatusTone> = {
  open: "steady", active: "good", confirmed: "good", draft: "cooling", "in-progress": "steady",
  overdue: "overdue", done: "good", closed: "good",
};

/** "in-progress" as "In progress": the stored word, readable. */
export function statusWord(stored: string): string {
  const spaced = stored.replace(/[-_]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Up to two initials of a name, for the header's icon place. */
function initialsOf(name: string): string {
  return name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word)).slice(0, 2).map((word) => word[0].toUpperCase()).join("");
}

interface RecordHeaderProps {
  record: RecordView;
  /** The record's type in words: "Issue". */
  typeLabel: string;
  statusField?: string;
  facts: readonly HeaderFact[];
  /** A symbol for the kind of record, in place of the name's initials (F-016 UI-01). Not read out: the type word says it. */
  icon?: string;
}

export function RecordHeader({ record, typeLabel, statusField, facts, icon }: RecordHeaderProps) {
  const name = record.displayName ?? typeLabel;
  const status = statusField === undefined || record.maskedFields.includes(statusField) ? undefined : record.fields[statusField];
  const level = record.sensitivity as SensitivityLevel;
  return (
    <header data-testid="record-header" style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", alignItems: "flex-start" }}>
      <span data-testid="record-icon" aria-hidden="true" style={{ display: "inline-flex", minWidth: "2.5em", minHeight: "2.5em", alignItems: "center", justifyContent: "center", borderRadius: "50%", background: "var(--color-surface-alt)" }}>
        {icon ?? (initialsOf(name) || "•")}
      </span>
      <div style={{ minWidth: 0, flex: "1 1 16em" }}>
        <h2 data-testid="record-name" style={{ margin: 0, overflowWrap: "anywhere" }}><TruncatedText text={name} maxCharacters={NAME_PLACE} /></h2>
        <p style={{ margin: 0, display: "flex", gap: "var(--space-1)", flexWrap: "wrap", alignItems: "center" }}>
          <span data-testid="record-type">{typeLabel}</span>
          {typeof status === "string" && status !== "" && (
            <span data-testid="record-status"><StatusChip tone={STATUS_TONES[status] ?? "steady"} word={statusWord(status)} /></span>
          )}
          {(level === "sensitive" || level === "restricted") && (
            <span data-testid="sensitivity-badge"><SensitivityBadge level={level} /></span>
          )}
        </p>
        {facts.length > 0 && (
          <dl style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", margin: 0 }}>
            {facts.slice(0, MOST_HEADER_FACTS).map((fact) => (
              <div key={fact.field} data-testid="record-fact" style={{ display: "flex", gap: "var(--space-1)" }}>
                <dt>{fact.label}:</dt>
                <dd style={{ margin: 0 }}><FieldValue record={record} field={fact.field} kind={fact.kind} /></dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </header>
  );
}
