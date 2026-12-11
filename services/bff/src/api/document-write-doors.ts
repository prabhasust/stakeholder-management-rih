// F-024 (FR-001 to FR-005, FR-021, FR-024; contracts/document-bff.openapi.yaml): the document doors that change things.
//   POST /api/v1/documents                                     uploadDocument (T065)
//   POST /api/v1/documents/{driveId}/{itemId}/label-retry      retryDocumentLabel (T066)
//   PATCH /api/v1/documents/{driveId}/{itemId}                 changeDocument (T080)
//   PUT /api/v1/documents/{driveId}/{itemId}/responsible-person changeDocumentResponsiblePerson (T091)
//   POST /api/v1/documents/{driveId}/{itemId}/removal          removeDocument (T091)
//
// An upload takes these steps, in the contract's order:
//   1 the body's shape, then size, file name and required fields: before the store is asked anything;
//   2 the three document settings, read as the user: none (or unreadable) is `no_document_settings`, and nothing after it
//     is checked; then the file type, the document type and the topics against them;
//   3 the parent, read as the user: one they may not open is the same 404 as one that does not exist;
//   4 F-006 `create` on a document at the parent's scope and level with the user as responsible person (403 otherwise),
//     then the retention label of the parent's kind (`no_retention_label`);
//   5 once per Idempotency-Key, the upload id (user, parent, title, bytes): an active document with that id is answered
//     `already_stored` with its stored values; a removed one is `document_removed`;
//   6 the file stored once through F-007, as the user, in the parent's folder with both labels;
//   7 one change set: the record, its topics, its `uploaded` history row and, for an interaction, F-016's link.
// The scope, sensitivity and responsible person never come from the body: the contract's body has none of them.
// Nothing is queued: a failed step saves nothing and the user tries again (Q6). The bytes are only passed on.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, refusal } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { factsOf } from "../access/record-facts";
import { withChangeLogged } from "../access/access-logging-steps";
import { kindWordOfTable, RECORD_KIND_WORDS, tableOfKindWord, type RecordKindWord } from "../documents/document-kinds";
import { checkChangeAgainstLists, documentChangeOf, documentChangeWrites, heldValuesOf } from "../documents/document-change";
import { historyWrite } from "../documents/document-history";
import { documentViewOf, PAGE_DOCUMENT_FIELDS, type JustUploaded, type RecordRef } from "../documents/document-page";
import { readDocumentSettings } from "../documents/document-settings";
import { storeWithLabelPacing } from "../documents/label-pacing";
import { mayRemoveDocument, type DocumentRemovalKind } from "../documents/removal-rights";
import { mayHoldDocument } from "../documents/responsible-person";
import { checkLimitsAndRequired, checkUpload, type UploadCheck, type UploadRequest } from "../documents/upload-checks";
import { uploadIdOf } from "../documents/upload-id";
import { recordDoorFieldsOf } from "../records/record-door-fields";
import { accessOfNamedUser } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import {
  notFound, problemOfRead, refusedField, refusedFor, unavailable, UUID, type DocumentDoorCall, type DocumentDoorOutcome,
  type DocumentDoorServices,
} from "./document-door-call";
import {
  changeStoredDocument, EDIT_RULE, keptReplyOf, pageReply, replyWithPage, writeDocumentChange, type DocumentRule,
} from "./document-write-call";
import { keyOf, once, problem, readyReader, refusedAndLogged } from "./register-write-doors";

// ---- POST /api/v1/documents: upload ----------------------------------------------------------------------------------

const UPLOAD_FIELDS = ["parentTable", "parentId", "title", "documentType", "documentDate", "fileName", "content", "topics"];
/** The contract's limits on the text fields; content may be at most the base64 of 4,194,304 bytes. */
const MOST_CHARACTERS = { title: 200, documentType: 100, documentDate: 10, fileName: 120, content: 5_592_408 } as const;
const MOST_TOPICS = 20;
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

/** What an upload body holds once its shape is checked. The content is still base64 text. */
interface UploadBody {
  parentKind: RecordKindWord;
  parentId: string;
  title: string;
  documentType: string;
  documentDate: string;
  fileName: string;
  content: Buffer;
  topicIds: string[];
}

/** The body's shape against the contract, or the field at fault. A missing text field counts as empty (M-07). */
function uploadBodyOf(body: unknown): { ok: true; value: UploadBody } | { ok: false; field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, field: "body" };
  const fields = body as Record<string, unknown>;
  // A field the contract does not have is refused by name: it could be an attempt to choose the owner or the level.
  const unknown = Object.keys(fields).find((name) => !UPLOAD_FIELDS.includes(name));
  if (unknown !== undefined) return { ok: false, field: unknown.slice(0, 60) };
  const text = (name: keyof typeof MOST_CHARACTERS): string | undefined => {
    const value = fields[name] ?? "";
    return typeof value === "string" && value.length <= MOST_CHARACTERS[name] ? value : undefined;
  };
  const parentKind = fields.parentTable;
  if (typeof parentKind !== "string" || !(RECORD_KIND_WORDS as readonly string[]).includes(parentKind)) return { ok: false, field: "parentTable" };
  if (typeof fields.parentId !== "string" || !UUID.test(fields.parentId)) return { ok: false, field: "parentId" };
  const topics = fields.topics ?? [];
  if (!Array.isArray(topics) || topics.length > MOST_TOPICS || new Set(topics).size !== topics.length
    || !topics.every((topic) => typeof topic === "string" && UUID.test(topic))) return { ok: false, field: "topics" };
  for (const name of ["title", "documentType", "documentDate", "fileName"] as const) {
    if (text(name) === undefined) return { ok: false, field: name };
  }
  // Content longer than the base64 of 4 MB is a file that is too large, said in the size words, not a bad request.
  const content = fields.content ?? "";
  if (typeof content !== "string" || content.length % 4 !== 0 || !BASE64.test(content)) return { ok: false, field: "content" };
  return {
    ok: true,
    value: {
      parentKind: parentKind as RecordKindWord, parentId: fields.parentId.toLowerCase(), title: text("title") as string,
      documentType: text("documentType") as string, documentDate: text("documentDate") as string, fileName: text("fileName") as string,
      content: Buffer.from(content, "base64"), topicIds: (topics as string[]).map((topic) => topic.toLowerCase()),
    },
  };
}

/** What `checkUpload` is given: the body's facts without the bytes. */
const checksOf = (upload: UploadBody): UploadRequest => ({
  size: upload.content.length, fileName: upload.fileName, title: upload.title, documentType: upload.documentType,
  documentDate: upload.documentDate, topicIds: upload.topicIds, parentKind: upload.parentKind,
});

const refusalOf = (check: Extract<UploadCheck, { ok: false }>): DocumentDoorOutcome => refusedFor(check.reason, { field: check.field });

/** The topics the body names, each with whether it is still in use; a topic the store does not hold is left out. */
async function topicsNamed(reader: RegisterReader, topicIds: readonly string[]) {
  if (topicIds.length === 0) return { ok: true as const, value: [] };
  const read = await reader.listIn("topic", "id", topicIds, { fields: ["active"] });
  if (!read.ok) return read;
  return { ok: true as const, value: read.value.map((topic) => ({ id: topic.id.toLowerCase(), active: topic.active !== false })) };
}

/** The document with this id, as the user may see it, archived and soft-deleted ones included. */
async function documentWithId(reader: RegisterReader, id: string) {
  const read = await reader.listIn("document", "id", [id], { fields: PAGE_DOCUMENT_FIELDS, expandTopics: true, includeArchived: true });
  if (!read.ok) return read;
  return { ok: true as const, value: read.value[0] as StoredRecord | undefined };
}

/**
 * The reply to an upload: the outcome and the document's page as the user now sees it. For a document just made, the
 * page takes the parent the door read and knows there are no links yet (`JustUploaded`).
 */
async function uploadReply(
  services: DocumentDoorServices, reader: RegisterReader, document: StoredRecord, outcome: string, justUploaded?: JustUploaded,
): Promise<DocumentDoorOutcome> {
  const view = await documentViewOf(reader, document, true, services.access.sharePointTenantHost, justUploaded);
  // The document exists, but its page could not be read back: the user is told the outcome is not known, never "not saved".
  if (!view.ok) return problem("outcome_unknown");
  return { kind: "ok", status: 201, body: { outcome, document: view.value } };
}

/** The writes of one stored upload: the record, its topics, its first history row and an interaction's own link. */
function uploadWrites(upload: UploadBody, id: string, parent: StoredRecord, stored: StoredFile, actedBy: string, now: Date): ChangeSetWrite[] {
  const { pointer, labelled, retentionLabelName } = stored;
  return [
    {
      action: "create", table: "document", id,
      fields: {
        title: upload.title, url: pointer.webUrl, driveId: pointer.ref.driveId, driveItemId: pointer.ref.itemId,
        documentType: upload.documentType, documentDate: upload.documentDate,
        scope: parent.scope, sensitivity: parent.sensitivity, responsiblePerson: actedBy,
        parentTable: tableOfKindWord(upload.parentKind), parentRecord: upload.parentId,
        fileName: upload.fileName, fileSize: upload.content.length,
        // A label that was not applied is not recorded: the page then names none (FR-003, M-02).
        ...(labelled
          ? { labelState: "applied", sensitivityLabel: pointer.sensitivityLabelId ?? "", retentionLabel: retentionLabelName }
          : { labelState: "not_applied", sensitivityLabel: "" }),
      },
    },
    ...upload.topicIds.map((topicId): ChangeSetWrite => ({ action: "associate", table: "document", id, relationship: "documentTopics", targetId: topicId })),
    historyWrite(id, "new", { action: "uploaded" }, actedBy, now),
    // F-016's and F-018's own readers find an interaction's files through this link.
    ...(upload.parentKind === "interaction"
      ? [{ action: "associate", table: "interaction", id: upload.parentId, relationship: "documents", targetId: id } as ChangeSetWrite]
      : []),
  ];
}

interface StoredFile {
  pointer: { webUrl: string; ref: { driveId: string; itemId: string }; sensitivityLabelId?: string | null };
  labelled: boolean;
  retentionLabelName: string;
}

/** Steps 5 to 7, once per Idempotency-Key. */
async function storeUpload(
  services: DocumentDoorServices, call: DocumentDoorCall, reader: RegisterReader, upload: UploadBody, parent: StoredRecord, retentionLabelName: string,
  storedWith: RecordRef,
): Promise<DocumentDoorOutcome> {
  const id = uploadIdOf({ userObjectId: call.claims.oid, parentTable: upload.parentKind, parentRecord: upload.parentId, title: upload.title, content: upload.content });
  const earlier = await documentWithId(reader, id);
  if (!earlier.ok) return problemOfRead(reader, earlier.failure, "one");
  if (earlier.value !== undefined) {
    // The same upload was made before. A removed document is not brought back and not stored again (M-27).
    const removal = earlier.value.removal;
    if (removal === "soft-deleted" || removal === "archived") return refusedFor("document_removed_upload");
    return uploadReply(services, reader, earlier.value, "already_stored");
  }

  const files = services.access.documentStoreFor?.(call.claims, call.requestId);
  if (!files) return unavailable;
  // Uploads close together can use up the label connector's limit; a throttled label waits once (label-pacing.ts).
  const stored = await storeWithLabelPacing(files, {
    parent: { table: upload.parentKind, recordId: upload.parentId }, hubDocumentId: id, fileName: upload.fileName, title: upload.title,
    documentType: upload.documentType, documentDate: upload.documentDate, content: upload.content, retentionLabelName,
  });
  if (stored.status === "failure") {
    if (stored.error.category === "not_allowed") return problem("not_allowed");
    return refusedFor("store_unavailable");
  }

  const user = await reader.user();
  const file: StoredFile = { pointer: stored.value.pointer, labelled: stored.value.outcome === "stored", retentionLabelName };
  const writes = uploadWrites(upload, id, parent, file, user.hubUserId, new Date());
  const written = await withChangeLogged(reader.request, {
    operation: call.route.operation, action: "create", storeTable: "srih_document", id: undefined, call: () => reader.applyChangeSet(writes), newIdOf: () => id,
  });
  if (written.status === "failure") {
    if (written.error.category === "log_unavailable") return problem("log_unavailable");
    // A document with this id exists that the user may not open (step 5 did not find it): the one 404 body.
    if (written.error.category === "conflict") return notFound;
    // The file is stored but not recorded. A retry names the same file, so it is not stored twice (M-24).
    return refusedFor("record_not_saved");
  }
  const recorded = await documentWithId(reader, id);
  if (!recorded.ok || recorded.value === undefined) return problem("outcome_unknown");
  return uploadReply(services, reader, recorded.value, file.labelled ? "stored" : "stored_label_not_applied", { storedWith });
}

export async function uploadDocumentDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  for (const parameter of call.query.keys()) return refusedField(parameter.slice(0, 60));
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const body = uploadBodyOf(call.body);
  if (!body.ok) return refusedField(body.field);
  const upload = body.value;
  const limits = checkLimitsAndRequired(checksOf(upload));
  if (limits && !limits.ok) return refusalOf(limits);

  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const settings = await readDocumentSettings(reader);
  if (!settings.ok) return problemOfRead(reader, settings.failure, "one");
  const topics = await topicsNamed(reader, upload.topicIds);
  if (!topics.ok) return problemOfRead(reader, topics.failure, "one");
  const checked = checkUpload(checksOf(upload), settings.value, topics.value);
  // The retention label is the last check, after the parent and the right to create (step 4).
  if (!checked.ok && checked.reason !== "no_retention_label") return refusalOf(checked);

  // The parent's title is read with its level, so the reply's "Stored with" needs no second read.
  const titleField = recordDoorFieldsOf(upload.parentKind)?.nameField;
  const parent = await reader.readOne(upload.parentKind as TableName, upload.parentId, ["scope", "sensitivity", ...(titleField ? [titleField] : [])]);
  if (!parent.ok) return problemOfRead(reader, parent.failure, "one");
  if (parent.value === undefined) return notFound;
  const user = await reader.user();
  const proposed = factsOf("document", { scope: parent.value.scope, sensitivity: parent.value.sensitivity, responsiblePerson: user.hubUserId });
  const decision = decideAction(user, "create", proposed);
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, "create", "document", decision);
  if (!checked.ok) return refusalOf(checked);

  const parentRecord = parent.value;
  const storedWith: RecordRef = {
    table: upload.parentKind, recordId: upload.parentId, title: titleField ? String(parentRecord[titleField] ?? "").slice(0, 200) : "",
  };
  return once(services, call, idempotency.key, () => keptReplyOf(storeUpload(services, call, reader, upload, parentRecord, checked.retentionLabelName, storedWith)));
}


// ---- POST /api/v1/documents/{driveId}/{itemId}/label-retry: try the labels again (T066) ----------------------------

/** The retention label of the document's parent kind, from the settings read as the user; or the refusal to send. */
async function retentionLabelOf(reader: RegisterReader, row: StoredRecord): Promise<{ label: string } | { refusal: DocumentDoorOutcome }> {
  const settings = await readDocumentSettings(reader);
  if (!settings.ok) return { refusal: problemOfRead(reader, settings.failure, "one") };
  if (settings.value === null) return { refusal: refusedFor("no_document_settings") };
  const kind = kindWordOfTable(String(row.parentTable ?? ""));
  const mapping = settings.value.mappings.find((candidate) => candidate.parentTable === kind);
  return mapping ? { label: mapping.retentionLabelName } : { refusal: refusedFor("no_retention_label") };
}

/**
 * F-006 `edit` on the document, only while its labels are not applied. F-007 applies both labels again as the user
 * (CR-F024-03); F-024 makes no label call of its own. When they are applied, the record takes the label state, the
 * sensitivity label the store now reports and the retention label, with a `label-retried` history row, in one change
 * set. When they are not, nothing is written and the reply says `label_not_applied` (the web app shows M-25).
 */
export async function retryDocumentLabelDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  return changeStoredDocument(services, call, EDIT_RULE, async ({ reader, row, address }) => {
    if (row.labelState === "applied") return refusedFor("label_already_applied");
    const retention = await retentionLabelOf(reader, row);
    if ("refusal" in retention) return retention.refusal;
    const files = services.access.documentStoreFor?.(call.claims, call.requestId);
    if (!files) return unavailable;
    const relabelled = await files.relabel(address, retention.label);
    if (relabelled.status === "failure") return relabelled.error.category === "not_found" ? notFound : refusedFor("store_unavailable");
    if (relabelled.value.outcome !== "labelled") return replyWithPage(services, call, address, { outcome: "label_not_applied" });

    const details = await files.readDocumentDetails(address);
    const sensitivityLabel = details.status === "success" ? details.value.sensitivityLabelId ?? "" : "";
    const user = await reader.user();
    const failed = await writeDocumentChange(reader, call.route.operation, row.id, [
      { action: "update", table: "document", id: row.id, version: String(row.version), changes: { labelState: "applied", sensitivityLabel, retentionLabel: retention.label } },
      historyWrite(row.id, String(row.version), { action: "label-retried" }, user.hubUserId, new Date()),
    ]);
    return failed ?? replyWithPage(services, call, address, { outcome: "labelled" });
  });
}

// ---- PATCH /api/v1/documents/{driveId}/{itemId}: change title, type, date or topics ---------------------------------

/**
 * F-006 `edit` on the document, on its version (If-Match). The body is checked before the store is asked anything;
 * the type and topics against their lists once the change is allowed. The record and one history row per changed
 * field are written in one change set. The reply is the document page as the user now sees it.
 */
export async function changeDocumentDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const parsed = documentChangeOf(call.body);
  if (!parsed.ok) {
    const { reason, field } = parsed.refusal;
    return reason === "bad_request" ? refusedField(field) : refusedFor(reason, { field });
  }
  const change = parsed.value;
  return changeStoredDocument(services, call, EDIT_RULE, async ({ reader, row, address }) => {
    const needsSettings = change.documentType !== undefined && change.documentType !== heldValuesOf(row).documentType;
    const settings = needsSettings ? await readDocumentSettings(reader) : { ok: true as const, value: null };
    if (!settings.ok) return problemOfRead(reader, settings.failure, "one");
    const topics = await topicsNamed(reader, change.topicIds ?? []);
    if (!topics.ok) return problemOfRead(reader, topics.failure, "one");
    const refusal = checkChangeAgainstLists(change, heldValuesOf(row), settings.value, topics.value);
    if (refusal) return refusedFor(refusal.reason, { field: refusal.field });

    const writes = documentChangeWrites(row, change, (await reader.user()).hubUserId, new Date());
    // Nothing differs from what the document holds: nothing is written, and the page is the reply.
    if (writes.length === 0) return pageReply(services, call, address);
    const failed = await writeDocumentChange(reader, call.route.operation, row.id, writes);
    return failed ?? pageReply(services, call, address);
  });
}

// ---- PUT /api/v1/documents/{driveId}/{itemId}/responsible-person: hand the document over (T091) ---------------------

/** The person named in a hand-over body, lower case; undefined when the body is not the contract's shape. */
function namedPersonOf(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return undefined;
  const fields = body as Record<string, unknown>;
  if (Object.keys(fields).some((name) => name !== "responsiblePerson")) return undefined;
  const named = fields.responsiblePerson;
  return typeof named === "string" && UUID.test(named) ? named.toLowerCase() : undefined;
}

/**
 * F-006 `edit` on the document as the caller, on its version (If-Match). The named person must be able to hold it
 * (`mayHoldDocument`, on their own access); otherwise `responsible_cannot_hold` and the earlier person is kept. The new
 * person and a `responsible-changed` history row are written in one change set. Naming the person who already holds it
 * writes nothing.
 */
export async function changeDocumentResponsiblePersonDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const named = namedPersonOf(call.body);
  if (named === undefined) return refusedField("responsiblePerson");
  return changeStoredDocument(services, call, EDIT_RULE, async ({ reader, row, address }) => {
    const earlier = String(row.responsiblePerson ?? "").toLowerCase();
    if (named === earlier) return pageReply(services, call, address);
    if (services.groupsOfNamedUser === undefined) return unavailable;
    const user = await reader.user();
    const namedAccess = named === user.hubUserId.toLowerCase() ? user : accessOfNamedUser(services.groupsOfNamedUser, reader.request.settings, named);
    if (!mayHoldDocument(namedAccess, factsOf("document", row))) return refusedFor("responsible_cannot_hold");

    const version = String(row.version);
    const failed = await writeDocumentChange(reader, call.route.operation, row.id, [
      { action: "update", table: "document", id: row.id, version, changes: { responsiblePerson: named } },
      historyWrite(row.id, version, { action: "responsible-changed", field: "responsiblePerson", fromValue: earlier, toValue: named }, user.hubUserId, new Date()),
    ]);
    return failed ?? pageReply(services, call, address);
  });
}

// ---- POST /api/v1/documents/{driveId}/{itemId}/removal: soft delete or archive (T091) -------------------------------

/** The contract's removal words, and the F-006 removal kind each one asks for. */
const REMOVAL_KIND_OF: Readonly<Record<"soft-deleted" | "archived", DocumentRemovalKind>> = { "soft-deleted": "soft-delete", archived: "archive" };

/** The removal a body asks for; undefined when the body is not the contract's shape. */
function removalAskedOf(body: unknown): "soft-deleted" | "archived" | undefined {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return undefined;
  const fields = body as Record<string, unknown>;
  if (Object.keys(fields).some((name) => name !== "kind")) return undefined;
  return fields.kind === "soft-deleted" || fields.kind === "archived" ? fields.kind : undefined;
}

/**
 * The removal rule: F-006 `delete` on the document, narrowed to the one role of the kind asked for (BRU-010: the S&E
 * Lead soft deletes, the Data Steward archives; `removal-rights.ts`).
 */
function removalRule(kind: DocumentRemovalKind): DocumentRule {
  return {
    action: "delete",
    decide: (user, row) => {
      const facts = factsOf("document", row);
      return mayRemoveDocument(user, kind, facts) ? decideAction(user, "delete", { ...facts, removalKind: kind }) : refusal("action_not_allowed");
    },
  };
}

/**
 * Sets `state` archived with the removal asked for, and its history row, in one change set. Nothing is deleted: the
 * links, labels and history stay, and the file stays in the document store (F-007 has no delete). No door brings a
 * document back in this build (DEC-F024-05); any further change is `document_removed`.
 */
export async function removeDocumentDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const asked = removalAskedOf(call.body);
  if (asked === undefined) return refusedField("kind");
  return changeStoredDocument(services, call, removalRule(REMOVAL_KIND_OF[asked]), async ({ reader, row, address }) => {
    const user = await reader.user();
    const version = String(row.version);
    const failed = await writeDocumentChange(reader, call.route.operation, row.id, [
      { action: "update", table: "document", id: row.id, version, changes: { state: "archived", removal: asked } },
      historyWrite(row.id, version, { action: asked }, user.hubUserId, new Date()),
    ]);
    return failed ?? pageReply(services, call, address);
  });
}
