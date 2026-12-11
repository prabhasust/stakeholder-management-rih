// F-024 T093 (UI-02 History; FR-021, NFR-002): the words of one history entry. The backend gives each change's earlier
// and new values as it stored them: a title or a date as text, a document type as its code, topics as their ids joined
// by commas and a responsible person as a hub user id. A person never reads a code or an id, so those are named from
// what the screen has read; a value the screen cannot name reads "Not shown", and an empty value reads "None".
import { formatDate } from "../../shared/format/date-time";
import type { components } from "./document-types";

export type HistoryEntry = components["schemas"]["HistoryEntry"];
type HistoryField = NonNullable<HistoryEntry["field"]>;

/** Names by id or code, for the values the backend stores as one. Each gives undefined for a value it does not know. */
export interface HistoryNames {
  typeName: (code: string) => string | undefined;
  topicName: (id: string) => string | undefined;
  personName: (hubUserId: string) => string | undefined;
}

const FIELD_WORDS: Readonly<Record<HistoryField, string>> = {
  title: "Title", documentType: "Document type", documentDate: "Document date", topics: "Topics", responsiblePerson: "Responsible person",
};

const NOT_SHOWN = "Not shown";

/** What happened, in a few words: "Title changed", "Linked to …", "Soft deleted". */
export function historyHeadline(entry: HistoryEntry): string {
  const linkedTitle = entry.linked?.title ?? NOT_SHOWN;
  switch (entry.action) {
    case "uploaded": return "Uploaded";
    case "changed": case "responsible-changed": return `${entry.field === null ? "Details" : FIELD_WORDS[entry.field]} changed`;
    case "linked": return `Linked to ${linkedTitle}`;
    case "unlinked": return `Link ended to ${linkedTitle}`;
    case "person-linked": return `Person linked: ${linkedTitle}`;
    case "person-unlinked": return `Person link ended: ${linkedTitle}`;
    case "soft-deleted": return "Soft deleted";
    case "archived": return "Archived";
    case "label-retried": return "Labels applied on a later try";
  }
}

/** The field whose earlier and new values an entry shows, or undefined for an entry that shows none. */
export function changedFieldOf(entry: HistoryEntry): HistoryField | undefined {
  return entry.action === "changed" || entry.action === "responsible-changed" ? entry.field ?? undefined : undefined;
}

/** One stored value of a field, as a person reads it. */
export function historyValueWords(field: HistoryField, value: string | null, names: HistoryNames): string {
  if (value === null || value === "") return "None";
  switch (field) {
    case "title": return value;
    case "documentDate": return formatDate(value);
    case "documentType": return names.typeName(value) ?? NOT_SHOWN;
    case "responsiblePerson": return names.personName(value.toLowerCase()) ?? NOT_SHOWN;
    case "topics": return value.split(",").map((id) => names.topicName(id.trim().toLowerCase()) ?? NOT_SHOWN).join(", ");
  }
}
