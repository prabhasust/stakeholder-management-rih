// F-024 T036 (FR-001, FR-013, FR-024, NFR-INT-06; contracts/document-bff.openapi.yaml): the document screens' client. It
// calls only the backend-for-frontend's document doors. A write carries the user action's Idempotency-Key, reused by its
// retries, and the version it changes as If-Match. Opening a file's bytes (openDocumentContent) is the page task's own
// request, because the reply is a file and not JSON.
import { newRequestId } from "../../shared/request-id";
import { backendDoor, queryText } from "../../shared/records/backend-door";
import { problemFromReply, RecordsProblem } from "../../shared/records/records-client";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import type { components } from "./document-types";

type Schemas = components["schemas"];
export type RecordKind = Schemas["RecordKind"];
export type RecordDocumentsPage = Schemas["RecordDocumentsPage"];
export type DocumentRow = Schemas["DocumentRow"];
export type DocumentView = Schemas["DocumentView"];
export type DocumentPageView = Schemas["DocumentPageView"];
export type DocumentHistoryPage = Schemas["DocumentHistoryPage"];
export type UploadRequest = Schemas["UploadRequest"];
export type UploadResult = Schemas["UploadResult"];
export type LabelRetryResult = Schemas["LabelRetryResult"];
export type DocumentSettingsView = Schemas["DocumentSettingsView"];

/** The Documents tab's filters; only the ones given are sent. `from` and `to` are dates (YYYY-MM-DD). */
export interface DocumentFilters {
  type?: string;
  topic?: string;
  role?: string;
  from?: string;
  to?: string;
  q?: string;
  includeRemoved?: boolean;
}

export interface DocumentListQuery extends DocumentFilters {
  cursor?: string;
  pageSize?: number;
}

/** One write to a document door: its path under `/api/v1`, method, body and the version it changes, if any. */
export interface DocumentWrite {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  body?: unknown;
  ifMatch?: string;
}

export interface DocumentClient {
  listRecordDocuments: (kind: RecordKind, recordId: string, query: DocumentListQuery) => Promise<RecordDocumentsPage>;
  getDocument: (driveId: string, itemId: string) => Promise<DocumentView>;
  listDocumentHistory: (driveId: string, itemId: string, query: { cursor?: string }) => Promise<DocumentHistoryPage>;
  getDocumentSettings: () => Promise<DocumentSettingsView>;
  /** uploadDocument and every other write. The Idempotency-Key is made once per user action and sent again on a retry. */
  sendWrite: (idempotencyKey: string, write: DocumentWrite) => Promise<unknown>;
  /**
   * The file's bytes, as the user, to open in the browser (`inline`) or to save (`attachment`). The reply is a file, not
   * JSON, so it is its own request; a refusal is the same RecordsProblem as any door's (M-22 has `field: file`).
   */
  openDocumentContent: (driveId: string, itemId: string, disposition: "inline" | "attachment") => Promise<Blob>;
}

/** The address of one document's doors; each part is encoded, so an id can never change the path. */
export const documentPath = (driveId: string, itemId: string): string =>
  `/documents/${encodeURIComponent(driveId)}/${encodeURIComponent(itemId)}`;

export function createDocumentClient(options: BackendDoorOptions): DocumentClient {
  const send = backendDoor("/api/v1", options);
  const get = (path: string) => send(path, { method: "GET" });
  return {
    listRecordDocuments: async (kind, recordId, query) =>
      (await get(`/record-documents/${encodeURIComponent(kind)}/${encodeURIComponent(recordId)}${queryText({ ...query })}`)) as RecordDocumentsPage,
    getDocument: async (driveId, itemId) => (await get(documentPath(driveId, itemId))) as DocumentView,
    listDocumentHistory: async (driveId, itemId, query) =>
      (await get(`${documentPath(driveId, itemId)}/history${queryText({ ...query })}`)) as DocumentHistoryPage,
    getDocumentSettings: async () => (await get("/document-settings")) as DocumentSettingsView,
    openDocumentContent: async (driveId, itemId, disposition) => {
      const doFetch = options.fetchImpl ?? fetch;
      const headers = { Authorization: `Bearer ${await options.getToken()}`, "X-Request-Id": newRequestId() };
      let reply: Response;
      try {
        reply = await doFetch(`/api/v1${documentPath(driveId, itemId)}/content${queryText({ disposition })}`, { method: "GET", headers });
      } catch {
        throw new RecordsProblem("no_answer");
      }
      if (!reply.ok) {
        const problem = await problemFromReply(reply);
        if (problem.kind === "not_signed_in") options.onNotSignedIn?.();
        throw problem;
      }
      return reply.blob();
    },
    sendWrite: (idempotencyKey, write) => {
      const headers: Record<string, string> = { "Idempotency-Key": idempotencyKey };
      if (write.ifMatch !== undefined) headers["If-Match"] = write.ifMatch;
      return send(write.path, { method: write.method, headers, body: write.body });
    },
  };
}
