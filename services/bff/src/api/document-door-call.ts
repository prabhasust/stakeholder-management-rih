// F-024 T026 (FR-024, FR-025; contracts/document-bff.openapi.yaml): what a document door is given and gives back. Kept
// apart from the doors, so the read and write doors share it without importing each other. The services, outcomes and
// kept replies are the register's (F-014), as for the commitment and risk doors, so every record door answers alike:
// one 404 body, the F-013 problem types, and `X-Request-Id` added by the server around the door.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { problemOfDocumentRefusal, type DocumentRefusal, type RefusalContext } from "./document-problems";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";

/** The fifteen operations of the contract: five read doors and ten write doors. */
export const DOCUMENT_READ_OPERATIONS = [
  "listRecordDocuments", "getDocument", "listDocumentHistory", "openDocumentContent", "getDocumentSettings",
] as const;
export const DOCUMENT_WRITE_OPERATIONS = [
  "uploadDocument", "changeDocument", "changeDocumentResponsiblePerson", "addDocumentRecordLink", "endDocumentRecordLink",
  "addDocumentPersonLink", "endDocumentPersonLink", "removeDocument", "retryDocumentLabel", "changeDocumentSetting",
] as const;
export type DocumentOperation = typeof DOCUMENT_READ_OPERATIONS[number] | typeof DOCUMENT_WRITE_OPERATIONS[number];

export interface DocumentRoute {
  operation: DocumentOperation;
  /** The path values, as sent; each door checks its own against the contract's limits. */
  kind?: string;
  recordId?: string;
  driveId?: string;
  itemId?: string;
  linkId?: string;
  key?: string;
}

export type DocumentDoorServices = RegisterDoorServices;
/** A file to send as it is: its bytes and the safe headers of `documents/content-reply.ts` (T044). */
export interface DocumentFileOutcome { kind: "file"; bytes: Buffer; headers: Record<string, string> }
export type DocumentDoorOutcome = RegisterDoorOutcome | DocumentFileOutcome;
export type DocumentDoorCall = Omit<RegisterDoorCall, "route"> & { route: DocumentRoute };
export type DocumentDoor = (services: DocumentDoorServices, call: DocumentDoorCall) => Promise<DocumentDoorOutcome>;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ok = (body: unknown): DocumentDoorOutcome => ({ kind: "ok", body });
export const unavailable: DocumentDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };
/** The one 404 body: a document that does not exist and one the user may not open look the same (FS-ACC-04). */
export const notFound: DocumentDoorOutcome = { kind: "problem", problem: problemOfDocumentRefusal("not_on_this_document") };
export const refusedFor = (reason: DocumentRefusal, context?: RefusalContext): DocumentDoorOutcome => ({
  kind: "problem", problem: problemOfDocumentRefusal(reason, context),
});
/** A request that names a parameter or field the contract does not have. */
export const refusedField = (field: string): DocumentDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });

/** The problem for a failed read: the settings read's store failure when there was one, else the read's own. */
export function problemOfRead(reader: RegisterReader, failure: ConnectorFailureResult, shape: "one" | "many"): DocumentDoorOutcome {
  return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, shape) };
}

/** Query parameters: only the named ones, each at most once. The first one outside names itself. */
export function checkedQuery(query: URLSearchParams, allowed: readonly string[]): { values: Record<string, string>; refusal?: DocumentDoorOutcome } {
  const values: Record<string, string> = {};
  for (const name of new Set(query.keys())) {
    if (!allowed.includes(name)) return { values, refusal: refusedField(name.slice(0, 60)) };
    const all = query.getAll(name);
    if (all.length > 1) return { values, refusal: refusedField(name) };
    values[name] = all[0];
  }
  return { values };
}

/** The reader of one door call; undefined when the caller has no store token (the door then fails closed). */
export function readerOf(services: DocumentDoorServices, call: DocumentDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}
