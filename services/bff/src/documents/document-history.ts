// F-024 (FR-021; data-model §5): the history rows of a document. A row is written in the same change set as the change
// it records, and is never changed or deleted (RS-26). One row per changed field.
// A row's id is worked out from the document, what happened and the version it happened to, so a write that is sent
// again (a lost reply, a retry) names the same row and cannot record one change twice.
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import { uuidVersion5 } from "../assistant/document-log-id";
import { UPLOAD_ID_NAMESPACE } from "./upload-id";

export type HistoryAction =
  | "uploaded" | "changed" | "linked" | "unlinked" | "person-linked" | "person-unlinked" | "responsible-changed"
  | "soft-deleted" | "archived" | "label-retried";

export interface HistoryEntry {
  action: HistoryAction;
  field?: "title" | "documentType" | "documentDate" | "topics" | "responsiblePerson";
  fromValue?: string | null;
  toValue?: string | null;
  linkedTable?: string;
  linkedRecord?: string;
}

/** The longest from or to value a row holds (data-model §5). */
const MOST_VALUE = 400;
const cut = (value: string | null | undefined) => (value === undefined || value === null ? null : value.slice(0, MOST_VALUE));

/**
 * One history row as a change-set write.
 * @param happenedTo the document's version the change was made to ("new" for the upload), so the id repeats with the change
 */
export function historyWrite(documentId: string, happenedTo: string, entry: HistoryEntry, actedBy: string, actedOn: Date): ChangeSetWrite {
  const name = [documentId, happenedTo, entry.action, entry.field ?? "", entry.linkedRecord ?? ""].join("|");
  return {
    action: "create", table: "document-history", id: uuidVersion5(UPLOAD_ID_NAMESPACE, name),
    fields: {
      document: documentId, action: entry.action, field: entry.field ?? null, fromValue: cut(entry.fromValue), toValue: cut(entry.toValue),
      linkedTable: entry.linkedTable ?? null, linkedRecord: entry.linkedRecord ?? null, actedBy, actedOn: actedOn.toISOString(),
    },
  };
}
