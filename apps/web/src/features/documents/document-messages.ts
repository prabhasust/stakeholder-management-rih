// F-024 T036 (FR-023, FR-024, NFR-002, NFR-UX-09, NFR-UX-10; contracts/document-screens-ui.md M-01 to M-27): the document
// screens' words, and the one place that pairs an icon with a word for a sensitivity level, a label state and a document
// type. A message says what happened and what to do next. None shows a code, an id or the word "scope". F-013's messages
// are used unchanged for 403, 404, 412, 429 and 503 other than M-23 and M-24, so they are not repeated here.
import type { IconName } from "../../shared/components/icon-name";

/** Words filled in at the moment of showing; a message uses only the ones it names. */
export interface MessageValues {
  /** The field as a person says it ("document type"), for M-07, M-08 and M-09. */
  fieldName?: string;
  /** The responsible person's name, for M-22. */
  personName?: string;
  /** The reason a setting is not valid, for M-21. */
  detail?: string;
}

const MESSAGES = {
  stored: "Document uploaded and labelled.",
  stored_label_not_applied: "Stored, but the label was not applied. You can try the label again from the document page.",
  file_empty: "This file is empty. Choose a file that has content.",
  file_too_large: "This file is bigger than 4 MB. Choose a smaller file.",
  file_type_not_allowed: "The hub doesn't accept this type of file. Allowed types are listed under the file box.",
  file_name_refused: "The file name has a character the document store doesn't allow (/ \\ : * ? \" < > |). Rename the file and try again.",
  required_missing: "Fill in {fieldName}.",
  not_on_list: "Choose a {fieldName} from the list.",
  retired_value: "That {fieldName} is no longer in use. Choose another.",
  no_retention_label: "No retention label is set for this kind of record, so the hub can't store the document. The hub administrator can set one.",
  no_document_settings: "Document types aren't set up yet, so the hub can't store documents. The hub administrator can set them up.",
  record_not_found: "That record can't be found. It may have been removed, or you may not have access.",
  different_access_level: "A document can only be linked to records with the same access level as the record it is stored with.",
  wrong_side_role: "That role is for the other kind of person. Choose a role for this person.",
  already_linked: "This document is already linked there.",
  parent_link_cannot_end: "This is the record the document is stored with. That link stays while the document exists.",
  responsible_cannot_hold: "That person can't be responsible for this document. Choose someone who can open and update it.",
  document_removed: "This document is archived, so it can't be changed.",
  document_moving: "This document is being moved. Try again in a few minutes.",
  label_already_applied: "The labels are already applied.",
  setting_invalid: "That setting isn't valid: {detail}. Nothing was changed.",
  file_missing: "This file can't be found. It may have been removed from the document store. Ask the responsible person, {personName}.",
  store_unavailable: "The document was not stored. The document store isn't available right now. Try again later.",
  record_not_saved: "The upload didn't finish. Try again; the hub won't store the file twice.",
  label_retry_failed: "The label still wasn't applied. Try again later.",
  already_stored: "This file is already in the hub for this record. It was not uploaded again, and the type, date and topics you chose were not applied. Change them from the document page if you need to.",
  document_removed_upload: "This file was uploaded before and the document is now archived, so it can't be uploaded again.",
} as const;

export type DocumentMessageReason = keyof typeof MESSAGES;
export const DOCUMENT_MESSAGE_REASONS = Object.keys(MESSAGES) as DocumentMessageReason[];

export function documentMessage(reason: DocumentMessageReason, values: MessageValues = {}): string {
  return MESSAGES[reason]
    .replace("{fieldName}", values.fieldName ?? "this field")
    .replace("{personName}", values.personName ?? "the person responsible")
    .replace("{detail}", values.detail ?? "see the setting");
}

/** An icon (when one is shown) and the word that always goes with it: colour and icon never carry meaning alone (NFR-UX-04). */
export interface IconAndWord { word: string; icon: IconName | undefined }

/** General needs no badge on a list; the levels above it show the lock (FS §9.5). */
export function sensitivityLook(level: "general" | "sensitive" | "restricted"): IconAndWord {
  const word = { general: "General", sensitive: "Sensitive", restricted: "Ministerial – restricted" }[level];
  return { word, icon: level === "general" ? undefined : "lock" };
}

export function labelStateLook(state: "applied" | "not_applied"): IconAndWord {
  return state === "applied" ? { word: "Labelled", icon: undefined } : { word: "Label not applied", icon: "error" };
}

/**
 * Every document type shows the same icon. No document colour token exists (research R-14), so type is told by its name,
 * and a retired type says so.
 * ASSUMPTION: the shared icon set has no document icon and shared design files are not F-024's to change, so the
 * existing "briefings" icon stands for a document until a person adds one.
 */
export function documentTypeLook(type: { code: string; name: string; retired: boolean }): IconAndWord {
  return { word: type.retired ? `${type.name} (retired)` : type.name, icon: "briefings" };
}
