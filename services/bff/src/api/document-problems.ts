// F-024 T026 (FR-024, NFR-002; data-model §7; contracts/document-screens-ui.md): the document doors' refusal reasons and
// the F-006 problem each is answered with, beside commitment-problems.ts. F-024 adds no problem type. The reply carries
// the problem type, the field at fault and, for a 400, the message words; the reason itself goes to tests and logs.
// M-26 (`already_stored`) is the words of a successful reply and M-01, M-02, M-25 belong to the web app, so none is here.
import type { DoorProblem } from "./record-door-problems";

/** A refusal's fixed words. `{field}`, `{detail}` and `{name}` are filled in by `problemOfDocumentRefusal`. */
const REFUSALS = {
  file_empty: { kind: "bad_request", field: "content", detail: "This file is empty. Choose a file that has content." },
  file_too_large: { kind: "bad_request", field: "content", detail: "This file is bigger than 4 MB. Choose a smaller file." },
  file_type_not_allowed: { kind: "bad_request", field: "fileName", detail: "The hub doesn't accept this type of file. Allowed types are listed under the file box." },
  file_name_refused: { kind: "bad_request", field: "fileName", detail: "The file name has a character the document store doesn't allow (/ \\ : * ? \" < > |). Rename the file and try again." },
  required_missing: { kind: "bad_request", detail: "Fill in {field}." },
  not_on_list: { kind: "bad_request", detail: "Choose a {field} from the list." },
  retired_value: { kind: "bad_request", detail: "That {field} is no longer in use. Choose another." },
  no_retention_label: { kind: "bad_request", field: "parentTable", detail: "No retention label is set for this kind of record, so the hub can't store the document. The hub administrator can set one." },
  no_document_settings: { kind: "bad_request", field: "documentType", detail: "Document types aren't set up yet, so the hub can't store documents. The hub administrator can set them up." },
  record_not_found: { kind: "bad_request", field: "recordId", detail: "That record can't be found. It may have been removed, or you may not have access." },
  different_access_level: { kind: "bad_request", field: "recordId", detail: "A document can only be linked to records with the same access level as the record it is stored with." },
  wrong_side_role: { kind: "bad_request", field: "roleId", detail: "That role is for the other kind of person. Choose a role for this person." },
  already_linked: { kind: "bad_request", field: "recordId", detail: "This document is already linked there." },
  parent_link_cannot_end: { kind: "bad_request", field: "linkId", detail: "This is the record the document is stored with. That link stays while the document exists." },
  responsible_cannot_hold: { kind: "bad_request", field: "responsiblePerson", detail: "That person can't be responsible for this document. Choose someone who can open and update it." },
  document_removed: { kind: "bad_request", field: "state", detail: "This document is archived, so it can't be changed." },
  // The same reason for an upload that matches an archived or soft-deleted document (M-27, not M-18).
  document_removed_upload: { kind: "bad_request", field: "state", detail: "This file was uploaded before and the document is now archived, so it can't be uploaded again." },
  document_moving: { kind: "bad_request", field: "state", detail: "This document is being moved. Try again in a few minutes." },
  label_already_applied: { kind: "bad_request", field: "labelState", detail: "The labels are already applied." },
  setting_invalid: { kind: "bad_request", field: "value", detail: "That setting isn't valid: {detail}. Nothing was changed." },
  // A 404 that says which part is missing, and only after the user is allowed to see the document (M-22).
  file_missing: { kind: "not_found", field: "file", detail: "This file can't be found. It may have been removed from the document store. Ask the responsible person, {name}." },
  // The one 404: the same body for a document that does not exist and one the user may not open.
  not_on_this_document: { kind: "not_found" },
  store_unavailable: { kind: "unavailable", detail: "The document was not stored. The document store isn't available right now. Try again later." },
  record_not_saved: { kind: "unavailable", detail: "The upload didn't finish. Try again; the hub won't store the file twice." },
} as const satisfies Record<string, DoorProblem>;

export type DocumentRefusal = keyof typeof REFUSALS;
export const DOCUMENT_REFUSALS = Object.keys(REFUSALS) as DocumentRefusal[];

/** What a door may add to a reason: the field it found at fault, a setting's reason, and the responsible person's name. */
export interface RefusalContext { field?: string; settingDetail?: string; responsibleName?: string }

/** The field name as a person says it, for M-07 to M-09. A field with no entry is used as it is. */
const PLAIN_FIELD_NAMES: Readonly<Record<string, string>> = {
  title: "title", documentType: "document type", documentDate: "document date", topics: "topic",
  roleId: "role", fileName: "file name", responsiblePerson: "responsible person",
};

export function problemOfDocumentRefusal(reason: DocumentRefusal, context: RefusalContext = {}): DoorProblem {
  const fixed: DoorProblem = REFUSALS[reason];
  const field = context.field ?? fixed.field;
  const words = fixed.detail
    ?.replace("{field}", PLAIN_FIELD_NAMES[field ?? ""] ?? field ?? "")
    .replace("{detail}", context.settingDetail ?? "")
    .replace("{name}", context.responsibleName ?? "the person responsible");
  return {
    kind: fixed.kind,
    ...(field === undefined ? {} : { field }),
    ...(words === undefined ? {} : { detail: words }),
  };
}
