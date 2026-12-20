// F-024 T072 (FR-009, FR-010, FR-012; data-model §2, §3 and §5; FS-DM-01, FS-DM-04): the rules of a document's links to
// further records and to people, and the writes that make or end one.
// - The door has already decided, with F-006 `edit` on the document alone, that the user may change the document. The
//   linked record or person is read as the user before these rules see it, so one they may not open never gets here.
// - A link is only to something at the document's own access level: the same scope and the same sensitivity.
// - The parent ("Stored with") is not a link row: it is always linked, and that link cannot end.
// - A person is linked with exactly one role, of the person's own side; a retired role is refused for a new link.
// - Each write goes in one change set with its history row, so the link and its record of who made it cannot part.
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import type { DocumentRefusal } from "../api/document-problems";
import { historyWrite } from "./document-history";
import { tableOfKindWord } from "./document-kinds";

/** Why a link is refused: the reason and the request field it is about. */
export interface LinkRefusal { reason: DocumentRefusal; field?: string }

/** What the rules need of the document: its access level and its parent. */
export interface LinkedDocument { id: string; scope: string; sensitivity: string; parentTable: string; parentRecord: string }

/** A further record, as read by the user: its store table, id and access level. */
export interface LinkTarget { table: string; recordId: string; scope: string; sensitivity: string }

/** A person, as read by the user. `internal` people take client roles; everyone else takes stakeholder roles. */
export interface LinkPerson { personId: string; scope: string; sensitivity: string; personType: string }

/** A role from the role list. */
export interface LinkRole { id: string; side: "stakeholder" | "client"; retired: boolean }

const sameLevel = (document: LinkedDocument, other: { scope: string; sensitivity: string }) =>
  document.scope === other.scope && document.sensitivity === other.sensitivity;

/**
 * The store table of a further record kind, or undefined. A person is never a further record: people are linked with a
 * role (FS-DM-01), so `person` gives undefined like any word that is not a kind.
 */
export function linkTableOf(kind: string): string | undefined {
  return kind === "person" ? undefined : tableOfKindWord(kind);
}

/**
 * Whether a new link to `target` is refused.
 * @param activeLinks the document's active record links
 */
export function recordLinkRefusal(
  document: LinkedDocument, target: LinkTarget, activeLinks: ReadonlyArray<{ linkedTable: string; linkedRecord: string }>,
): LinkRefusal | undefined {
  const isParent = target.table === document.parentTable && target.recordId === document.parentRecord;
  if (isParent) return { reason: "already_linked", field: "recordId" };
  if (!sameLevel(document, target)) return { reason: "different_access_level", field: "recordId" };
  const linked = activeLinks.some((link) => link.linkedTable === target.table && link.linkedRecord === target.recordId);
  if (linked) return { reason: "already_linked", field: "recordId" };
  return undefined;
}

/**
 * Whether ending the record link `linkId` is refused. The parent's id gives its own words; a link that is missing,
 * ended or another document's is the one 404, so nothing is learned about any other document.
 * @param link the link row with that id, as the user may read it, or undefined
 */
export function endRecordLinkRefusal(
  document: LinkedDocument, linkId: string, link: { id: string; document: string; active: boolean } | undefined,
): LinkRefusal | undefined {
  if (linkId === document.parentRecord) return { reason: "parent_link_cannot_end", field: "linkId" };
  if (link === undefined || link.document !== document.id || !link.active) return { reason: "not_on_this_document" };
  return undefined;
}

/**
 * Whether a new link of `person` in `role` is refused.
 * @param role the role from the role list, or undefined when there is no such role
 * @param activeLinks the document's active person links
 */
export function personLinkRefusal(
  document: LinkedDocument, person: LinkPerson, role: LinkRole | undefined, activeLinks: ReadonlyArray<{ person: string; role: string }>,
): LinkRefusal | undefined {
  if (role === undefined) return { reason: "record_not_found", field: "roleId" };
  if (role.retired) return { reason: "retired_value", field: "roleId" };
  if (!sameLevel(document, person)) return { reason: "different_access_level", field: "personId" };
  const personSide = person.personType === "internal" ? "client" : "stakeholder";
  if (role.side !== personSide) return { reason: "wrong_side_role", field: "roleId" };
  const linked = activeLinks.some((link) => link.person === person.personId && link.role === role.id);
  if (linked) return { reason: "already_linked", field: "personId" };
  return undefined;
}

/**
 * Whether ending a person link is refused. A link that is missing, ended or another document's is the one 404. A link
 * whose role has since been retired may still end.
 */
export function endPersonLinkRefusal(document: LinkedDocument, link: { artefact: string; active: boolean } | undefined): LinkRefusal | undefined {
  if (link === undefined || link.artefact !== document.id || !link.active) return { reason: "not_on_this_document" };
  return undefined;
}

/** Who made a change and when, for its history row. */
export interface ActedBy { userId: string; on: Date }

/** A new link to a further record, and its `linked` history row. No scope or level is sent: the store takes the document's. */
export function recordLinkWrites(documentId: string, linkId: string, target: LinkTarget, actedBy: ActedBy): ChangeSetWrite[] {
  return [
    { action: "create", table: "document-link", id: linkId, fields: { document: documentId, linkedTable: target.table, linkedRecord: target.recordId } },
    // The history row is named by the link, so a link made, ended and made again gets a row each time.
    historyWrite(documentId, linkId, { action: "linked", linkedTable: target.table, linkedRecord: target.recordId }, actedBy.userId, actedBy.on),
  ];
}

/** Ending a record link: the link is archived, never deleted, with its `unlinked` history row. */
export function endRecordLinkWrites(
  documentId: string, link: { id: string; version: string; linkedTable: string; linkedRecord: string }, actedBy: ActedBy,
): ChangeSetWrite[] {
  return [
    { action: "update", table: "document-link", id: link.id, version: link.version, changes: { state: "archived" } },
    historyWrite(documentId, link.id, { action: "unlinked", linkedTable: link.linkedTable, linkedRecord: link.linkedRecord }, actedBy.userId, actedBy.on),
  ];
}

/** A new person link with one role, and its `person-linked` history row. The link date is the day it is made, in Canberra. */
export function personLinkWrites(
  documentId: string, linkId: string, link: { personId: string; roleId: string; linkDate: string }, actedBy: ActedBy,
): ChangeSetWrite[] {
  return [
    {
      action: "create", table: "link", id: linkId,
      // A person link may point at several tables, so the write says which one (as F-021's commitment links do).
      fields: { person: link.personId, artefact: `document:${documentId}`, role: link.roleId, linkType: "mentioned", roleSource: "user", linkDate: link.linkDate },
    },
    historyWrite(documentId, linkId, { action: "person-linked", linkedTable: "contact", linkedRecord: link.personId }, actedBy.userId, actedBy.on),
  ];
}

/** Ending a person link: archived, never deleted, with its `person-unlinked` history row. */
export function endPersonLinkWrites(documentId: string, link: { id: string; version: string; personId: string }, actedBy: ActedBy): ChangeSetWrite[] {
  return [
    { action: "update", table: "link", id: link.id, version: link.version, changes: { state: "archived" } },
    historyWrite(documentId, link.id, { action: "person-unlinked", linkedTable: "contact", linkedRecord: link.personId }, actedBy.userId, actedBy.on),
  ];
}
