// F-024 T073 (FR-009, FR-010, FR-012; contracts/document-bff.openapi.yaml): adding and ending a document's links to further
// records and to people. Each door takes the shared steps of a change to one stored document (document-write-call.ts):
// F-006 `edit` on the document alone decides it. The record or person to link is then read as the user, so a hidden one
// and a missing one get the same reply. The rules are in documents/document-links.ts; the link and its history row are
// written in one logged change set. The reply is the document page as the user now sees it. No file is moved or copied.
import type { TableName } from "../../../../packages/canonical-model/types";
import { canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";
import { uuidVersion5 } from "../assistant/document-log-id";
import {
  endPersonLinkRefusal, endPersonLinkWrites, endRecordLinkRefusal, endRecordLinkWrites, linkTableOf, personLinkRefusal,
  personLinkWrites, recordLinkRefusal, recordLinkWrites, type LinkedDocument, type LinkRefusal,
} from "../documents/document-links";
import { UPLOAD_ID_NAMESPACE } from "../documents/upload-id";
import type { RegisterReader } from "../register/register-reads";
import { rolesOf } from "../risks/risk-reference";
import {
  notFound, refusedField, refusedFor, UUID, type DocumentDoorCall, type DocumentDoorOutcome, type DocumentDoorServices,
} from "./document-door-call";
import { changeStoredDocument, EDIT_RULE, pageReply, writeDocumentChange, type StoredDocument } from "./document-write-call";
import { clock, problem, problemOfWrite } from "./register-write-doors";

const textOf = (value: unknown) => (typeof value === "string" ? value : "");

/** The document as the link rules need it. */
const linkedDocumentOf = (stored: StoredDocument): LinkedDocument => ({
  id: stored.row.id, scope: textOf(stored.row.scope), sensitivity: textOf(stored.row.sensitivity),
  parentTable: textOf(stored.row.parentTable), parentRecord: textOf(stored.row.parentRecord),
});

const refusalOutcome = (refusal: LinkRefusal): DocumentDoorOutcome =>
  (refusal.reason === "not_on_this_document" ? notFound : refusedFor(refusal.reason, { field: refusal.field }));

/** The two-field body of a link request, or the first field at fault (an unknown field is refused by its name). */
function linkBodyOf(body: unknown, fields: readonly [string, string]): Record<string, string> | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const sent = body as Record<string, unknown>;
  const unknown = Object.keys(sent).find((name) => !fields.includes(name));
  if (unknown !== undefined) return { field: unknown.slice(0, 60) };
  const missing = fields.find((name) => typeof sent[name] !== "string");
  if (missing !== undefined) return { field: missing };
  return { [fields[0]]: sent[fields[0]] as string, [fields[1]]: sent[fields[1]] as string };
}

/** A new link's id, the same when the request is sent again with the same Idempotency-Key. */
const newLinkId = (stored: StoredDocument, what: string) => uuidVersion5(UPLOAD_ID_NAMESPACE, `${stored.row.id}|${stored.key}|${what}`);

/** The link's id from the path, checked before anything is read. */
function linkIdOf(call: DocumentDoorCall): string | undefined {
  const linkId = call.route.linkId;
  return linkId !== undefined && UUID.test(linkId) ? linkId : undefined;
}

/** Writes the change set and answers with the page; the change step's own problem when the write fails. */
async function writeAndReply(
  services: DocumentDoorServices, call: DocumentDoorCall, stored: StoredDocument, writes: Parameters<typeof writeDocumentChange>[3], status?: 201,
): Promise<DocumentDoorOutcome> {
  const failed = await writeDocumentChange(stored.reader, call.route.operation, stored.row.id, writes);
  return failed ?? pageReply(services, call, stored.address, status);
}

/** The document's active record links, as the user may read them. */
const recordLinksOf = (reader: RegisterReader, documentId: string) =>
  reader.listAll("document-link", { where: { document: documentId }, fields: ["linkedTable", "linkedRecord"], pageSize: 100 }, 2);

/** The document's active person links, as the user may read them. */
const personLinksOf = (reader: RegisterReader, documentId: string) =>
  reader.listAll("link", { where: { artefact: documentId }, fields: ["person", "role"], pageSize: 100 }, 2);

/** POST /api/v1/documents/{driveId}/{itemId}/record-links */
export async function addDocumentRecordLinkDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const body = linkBodyOf(call.body, ["table", "recordId"]);
  if ("field" in body) return refusedField(body.field);
  const table = linkTableOf(body.table);
  if (table === undefined) return refusedField("table");
  if (!UUID.test(body.recordId)) return refusedField("recordId");
  return changeStoredDocument(services, call, EDIT_RULE, async (stored) => {
    const { reader } = stored;
    // The record is read as the user: one they may not open is "not found", in the same words as one that is missing.
    const target = await reader.readOne(body.table as TableName, body.recordId, ["scope", "sensitivity"]);
    if (!target.ok) return problemOfWrite(reader, target.failure);
    if (target.value === undefined) return refusedFor("record_not_found", { field: "recordId" });
    const links = await recordLinksOf(reader, stored.row.id);
    if (!links.ok) return problemOfWrite(reader, links.failure);
    const linkTarget = { table, recordId: body.recordId, scope: textOf(target.value.scope), sensitivity: textOf(target.value.sensitivity) };
    const active = links.value.rows.map((row) => ({ linkedTable: textOf(row.linkedTable), linkedRecord: textOf(row.linkedRecord) }));
    const refusal = recordLinkRefusal(linkedDocumentOf(stored), linkTarget, active);
    if (refusal) return refusalOutcome(refusal);
    const user = await reader.user();
    const writes = recordLinkWrites(stored.row.id, newLinkId(stored, "record-link"), linkTarget, { userId: user.hubUserId, on: clock(services) });
    return writeAndReply(services, call, stored, writes, 201);
  }, "none");
}

/** POST /api/v1/documents/{driveId}/{itemId}/record-links/{linkId}/end. If-Match is the link's version. */
export async function endDocumentRecordLinkDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const linkId = linkIdOf(call);
  if (linkId === undefined) return refusedField("linkId");
  return changeStoredDocument(services, call, EDIT_RULE, async (stored) => {
    const { reader } = stored;
    const links = await recordLinksOf(reader, stored.row.id);
    if (!links.ok) return problemOfWrite(reader, links.failure);
    // Only this document's active links are read, so a link of another document or an ended one is simply not found.
    const row = links.value.rows.find((candidate) => candidate.id === linkId);
    const refusal = endRecordLinkRefusal(linkedDocumentOf(stored), linkId, row && { id: row.id, document: stored.row.id, active: true });
    if (refusal) return refusalOutcome(refusal);
    // Checked after the link is found, so a wrong version says nothing about a link the user cannot see.
    if (String(row!.version) !== stored.version) return problem("conflict");
    const user = await reader.user();
    const link = { id: linkId, version: String(row!.version), linkedTable: textOf(row!.linkedTable), linkedRecord: textOf(row!.linkedRecord) };
    return writeAndReply(services, call, stored, endRecordLinkWrites(stored.row.id, link, { userId: user.hubUserId, on: clock(services) }));
  }, "link");
}

/** POST /api/v1/documents/{driveId}/{itemId}/people */
export async function addDocumentPersonLinkDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const body = linkBodyOf(call.body, ["personId", "roleId"]);
  if ("field" in body) return refusedField(body.field);
  if (!UUID.test(body.personId)) return refusedField("personId");
  if (!UUID.test(body.roleId)) return refusedField("roleId");
  return changeStoredDocument(services, call, EDIT_RULE, async (stored) => {
    const { reader } = stored;
    const person = await reader.readOne("person", body.personId, ["personType", "scope", "sensitivity"]);
    if (!person.ok) return problemOfWrite(reader, person.failure);
    if (person.value === undefined) return refusedFor("record_not_found", { field: "personId" });
    const roles = await rolesOf(reader);
    if (!roles.ok) return problemOfWrite(reader, roles.failure);
    const links = await personLinksOf(reader, stored.row.id);
    if (!links.ok) return problemOfWrite(reader, links.failure);
    const linkPerson = {
      personId: body.personId, scope: textOf(person.value.scope), sensitivity: textOf(person.value.sensitivity), personType: textOf(person.value.personType),
    };
    const role = roles.value.find((candidate) => candidate.id === body.roleId);
    const active = links.value.rows.map((row) => ({ person: textOf(row.person), role: textOf(row.role) }));
    const refusal = personLinkRefusal(linkedDocumentOf(stored), linkPerson, role, active);
    if (refusal) return refusalOutcome(refusal);
    const user = await reader.user();
    const now = clock(services);
    const link = { personId: body.personId, roleId: body.roleId, linkDate: canberraDateOf(now) };
    return writeAndReply(services, call, stored, personLinkWrites(stored.row.id, newLinkId(stored, "person-link"), link, { userId: user.hubUserId, on: now }), 201);
  }, "none");
}

/** POST /api/v1/documents/{driveId}/{itemId}/people/{linkId}/end. If-Match is the link's version. */
export async function endDocumentPersonLinkDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const linkId = linkIdOf(call);
  if (linkId === undefined) return refusedField("linkId");
  return changeStoredDocument(services, call, EDIT_RULE, async (stored) => {
    const { reader } = stored;
    const links = await personLinksOf(reader, stored.row.id);
    if (!links.ok) return problemOfWrite(reader, links.failure);
    const row = links.value.rows.find((candidate) => candidate.id === linkId);
    const refusal = endPersonLinkRefusal(linkedDocumentOf(stored), row && { artefact: stored.row.id, active: true });
    if (refusal) return refusalOutcome(refusal);
    if (String(row!.version) !== stored.version) return problem("conflict");
    const user = await reader.user();
    const link = { id: linkId, version: String(row!.version), personId: textOf(row!.person) };
    return writeAndReply(services, call, stored, endPersonLinkWrites(stored.row.id, link, { userId: user.hubUserId, on: clock(services) }));
  }, "link");
}
