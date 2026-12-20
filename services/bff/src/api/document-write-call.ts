// F-024: the steps every changing door on one stored document shares, in the order the commitment doors take them:
//   1 the path (drive and item), the Idempotency-Key and the If-Match version, before the store is asked anything;
//   2 the document, found as the user: one they may not open is the one 404 body;
//   3 F-006's decision on the stored document (a refusal is logged, 403); a removed document takes no change (M-18);
//   4 once per Idempotency-Key, so a repeat is decided again and then given the kept reply: the version sent must be the
//     stored one (412), then the door's own change, written with its history rows in one logged change set;
//   5 the document's page, read again as the user, in the reply.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type Decision, type UserAccess } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import { withChangeLogged } from "../access/access-logging-steps";
import { findDocument } from "../documents/document-page";
import type { RegisterReader } from "../register/register-reads";
import { getDocumentDoor } from "./document-doors";
import {
  notFound, refusedField, refusedFor, unavailable, type DocumentDoorCall, type DocumentDoorOutcome, type DocumentDoorServices,
} from "./document-door-call";
import type { RegisterDoorOutcome } from "./register-door-call";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged, versionOf } from "./register-write-doors";

/** A drive or item id as the contract allows it: 1 to 128 characters, no slash. */
const ADDRESS_PART = /^[^/]{1,128}$/;

export interface DocumentAddress { driveId: string; itemId: string }

/** What a door's own change is given once the document is found and the change decided. */
export interface StoredDocument {
  reader: RegisterReader;
  row: StoredRecord;
  address: DocumentAddress;
  /** The Idempotency-Key of this request, for ids that must be the same when it is sent again. */
  key: string;
  /** The If-Match version sent, when the door compares it itself (a link's own version). */
  version?: string;
}

/**
 * Which version the If-Match header names: the document's (checked here), a link's (required here and checked by the
 * door, which alone knows the link), or none (a new link has no version to match).
 */
export type IfMatchUse = "document" | "link" | "none";

/** The F-006 action a door asks for, and how it is decided on the stored document. */
export interface DocumentRule {
  action: "edit" | "delete";
  decide: (user: UserAccess, row: StoredRecord) => Decision;
}

/** F-006 `edit` on the stored document: the rule of every changing door but the removal door. */
export const EDIT_RULE: DocumentRule = { action: "edit", decide: (user, row) => decideAction(user, "edit", factsOf("document", row)) };

/** The kept replies hold register outcomes. A changing door never answers with a file, so its outcome is one of them. */
export async function keptReplyOf(outcome: Promise<DocumentDoorOutcome>): Promise<RegisterDoorOutcome> {
  const reply = await outcome;
  if (reply.kind === "file") throw new Error("A changing document door never answers with a file.");
  return reply;
}

const isRemoved = (row: StoredRecord) => row.removal === "soft-deleted" || row.removal === "archived";

/** Steps 1 to 4 around `change`, under the door's F-006 rule. */
export async function changeStoredDocument(
  services: DocumentDoorServices, call: DocumentDoorCall, rule: DocumentRule, change: (stored: StoredDocument) => Promise<DocumentDoorOutcome>,
  ifMatch: IfMatchUse = "document",
): Promise<DocumentDoorOutcome> {
  const driveId = call.route.driveId ?? "";
  const itemId = call.route.itemId ?? "";
  if (!ADDRESS_PART.test(driveId)) return refusedField("driveId");
  if (!ADDRESS_PART.test(itemId)) return refusedField("itemId");
  for (const parameter of call.query.keys()) return refusedField(parameter.slice(0, 60));
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const version = versionOf(call);
  if (version === undefined && ifMatch !== "none") return refusedField("If-Match");

  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure !== undefined) return problemOfWrite(reader, settingsFailure);
  const found = await findDocument(reader, driveId, itemId);
  if (!found.ok) return problemOfWrite(reader, found.failure);
  if (found.value === undefined) return notFound;
  const row = found.value;
  const decision = rule.decide(user, row);
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, rule.action, "document", decision, row.id);
  if (isRemoved(row)) return refusedFor("document_removed");

  const stored: StoredDocument = { reader, row, address: { driveId, itemId }, key: idempotency.key, version };
  // The route names the document by drive and item (and a link, when there is one); a kept reply is bound to that address.
  const routeId = [driveId, itemId, call.route.linkId].filter((part) => part !== undefined).join("/");
  const keyedCall = { ...call, route: { operation: call.route.operation, id: routeId } };
  const documentVersionMatches = ifMatch !== "document" || String(row.version) === version;
  const changeOnce = () => (documentVersionMatches ? change(stored) : Promise.resolve(problem("conflict")));
  return once(services, keyedCall, idempotency.key, () => keptReplyOf(changeOnce()));
}

/**
 * Writes one change of a document and its history rows as one change set, logged by F-006 first. A stale version is
 * 412; a store that did not answer in time is "could not confirm"; any other failure is the store's own problem.
 */
export async function writeDocumentChange(reader: RegisterReader, operation: string, documentId: string, writes: ChangeSetWrite[]): Promise<DocumentDoorOutcome | undefined> {
  const written = await withChangeLogged(reader.request, {
    operation, action: "edit", storeTable: "srih_document", id: documentId, call: () => reader.applyChangeSet(writes),
  });
  if (written.status === "success") return undefined;
  return written.error.category === "log_unavailable" ? problem("log_unavailable") : problemOfWrite(reader, written);
}

/** Step 5 for the link doors: the reply is the document page itself, as the user now sees it; or "could not confirm". */
export async function pageReply(
  services: DocumentDoorServices, call: DocumentDoorCall, address: DocumentAddress, status?: 201,
): Promise<DocumentDoorOutcome> {
  const reply = await replyWithPage(services, call, address, {});
  if (reply.kind !== "ok") return reply;
  return { kind: "ok", body: (reply.body as { document: unknown }).document, ...(status === undefined ? {} : { status }) };
}

/** Step 5: the reply, the given fields with the document page as the user now sees it; or "could not confirm". */
export async function replyWithPage(
  services: DocumentDoorServices, call: DocumentDoorCall, address: DocumentAddress, fields: Record<string, unknown>,
): Promise<DocumentDoorOutcome> {
  const page = await getDocumentDoor(services, { ...call, route: { operation: "getDocument", ...address }, query: new URLSearchParams(), body: undefined });
  // The change was made but its page could not be read back: the user is told it could not be confirmed, never "not saved".
  if (page.kind !== "ok") return problem("outcome_unknown");
  return { kind: "ok", body: { ...fields, document: page.body } };
}
