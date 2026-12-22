// F-045 T047 (FR-003, FR-004; contract schema WatchItemFields): the fields every watch item view shares, made from a stored row.
// Pure: no store and no clock of its own (the caller passes the hub's clock). Every value shown here is public text from the feed; the
// view adds nothing the row does not hold, and a value that is not the type the contract says is left out rather than guessed.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { consultationStatusOf, type ConsultationStatus } from "./consultation-status";

export type WatchItemKind = "policy_item" | "consultation";

/** The contract's WatchItemFields. A policy item has no opening date, closing date or status. */
export interface WatchItemFieldsView {
  id: string;
  kind: WatchItemKind;
  title: string;
  organisationName: string;
  publishedAt: string;
  opensAt?: string;
  closesAt?: string;
  consultationStatus?: ConsultationStatus;
}

/** The fields a list row is made from. */
export const LIST_ROW_FIELDS = ["kind", "title", "organisationName", "publishedAt", "opensAt", "closesAt"] as const;

const text = (value: unknown): string | undefined => (typeof value === "string" && value.length > 0 ? value : undefined);

/**
 * The shared fields of one stored item, or undefined when the row is not a well-formed watch item (so a damaged row is left out of a
 * list and answered as missing, never shown half-made). A consultation with no closing date is a policy item: its status could not be told.
 */
export function watchItemFieldsOf(row: StoredRecord, now: Date): WatchItemFieldsView | undefined {
  const title = text(row.title);
  const organisationName = text(row.organisationName);
  const publishedAt = text(row.publishedAt);
  if (title === undefined || organisationName === undefined || publishedAt === undefined) return undefined;
  const closesAt = text(row.closesAt);
  const opensAt = text(row.opensAt);
  if (row.kind === "consultation" && closesAt !== undefined) {
    return { id: row.id, kind: "consultation", title, organisationName, publishedAt, ...(opensAt === undefined ? {} : { opensAt }), closesAt, consultationStatus: consultationStatusOf(closesAt, now) };
  }
  return { id: row.id, kind: "policy_item", title, organisationName, publishedAt };
}
