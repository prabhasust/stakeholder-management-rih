// The words and the link of one list entry (F-032 FR-011, FR-013, T077). The text is worked out when the list is read, from the record
// as the viewer may see it now, so a stored row never holds a title or a date (D12). Only approved placeholders are filled:
// {whatHappened} is the kind in words, {recordKind} the kind of record, {date} a commitment's due day and {title} a commitment's
// title. A title and a date are given for a commitment of sensitivity general only (FR-002 step 2); for anything else the
// placeholder is left out, so the entry never says more than the viewer's access allows, and never a person's name.
import type { NotificationRecordTable } from "./raise";
import { BUILT_IN_WORDING } from "../../../../packages/notification-rules/wording";
import { kindWordsOf } from "../../../../packages/notification-rules/words";
import type { NotificationKind } from "../../../../packages/notification-rules/kinds";

/** The glossary word for each table a notification can be about. A person and an organisation are both a stakeholder. */
const RECORD_KIND_WORDS: Record<NotificationRecordTable, string> = {
  commitment: "commitment", position: "position", risk: "risk", person: "stakeholder", organisation: "stakeholder",
};

/** The contract's `RecordKind` of a table: the same five words. */
export const recordKindOf = (table: NotificationRecordTable): NotificationRecordTable => table;

/**
 * The hub address of the record page. The contract's pattern allows one word and an id. ASSUMPTION (for the owner at G5): a person or
 * an organisation is shown at `/stakeholders/<id>` or `/organisations/<id>`, which the web app turns into the register's page;
 * the register's own address has three parts (`/stakeholders/people/<id>`) and does not fit the pattern.
 */
export function recordPathOf(table: NotificationRecordTable, id: string): string {
  const start = { commitment: "my-commitments", position: "positions", risk: "risks", person: "stakeholders", organisation: "organisations" }[table];
  return `/${start}/${id.toLowerCase()}`;
}

export interface WordsInput {
  kind: NotificationKind;
  recordTable: NotificationRecordTable;
  /** The setting text for this kind's wording, or undefined for the built-in one. */
  wording: string;
  /** A commitment's due day (YYYY-MM-DD) and title, given only when the commitment is of sensitivity general. */
  dueDate: string | null;
  title: string | null;
}

/** The entry's one line: the wording with its placeholders filled and the empty ones dropped. */
export function whatHappenedOf(input: WordsInput): string {
  const filled: Record<string, string> = {
    whatHappened: kindWordsOf(input.kind), recordKind: RECORD_KIND_WORDS[input.recordTable], date: input.dueDate ?? "", title: input.title ?? "",
  };
  const text = input.wording.replace(/\{(whatHappened|recordKind|date|title)\}/g, (_match, name: string) => filled[name]);
  // A dropped placeholder leaves a double space; the line is trimmed to single spaces and cut to the contract's 200.
  return text.replace(/\s+/g, " ").trim().slice(0, 200) || kindWordsOf(input.kind);
}

export { BUILT_IN_WORDING };
