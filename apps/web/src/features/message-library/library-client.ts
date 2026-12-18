// F-022 (FR-011, FR-012, FR-015, FR-016, FR-017, FR-036, NFR-INT-06): the message library's client. It calls only the backend-for-frontend's
// position doors. A write carries the user action's Idempotency-Key, reused by its retries, and the version it changes as If-Match.
import { queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import { asRead, libraryDoor } from "./library-door";
import type { PositionCardPage, PositionListQuery, PositionTypeCode, PositionView } from "./library-types";

/** The content of a version a person writes. The hub decides the rest (status, authors, audience, lock). */
export interface VersionContent { title?: string; positionType?: PositionTypeCode; wording?: string }

/** What a return that ends the approver's sight of the position answers (the position is gone from their view). */
export interface ReturnReceipt { returned: true }

export interface LibraryClient {
  listPositions: (query: PositionListQuery) => Promise<PositionCardPage>;
  searchPositions: (keyword: string, cursor?: string) => Promise<PositionCardPage>;
  getPosition: (id: string) => Promise<PositionView>;
  /** Starts a new version (a Draft). With no content the Draft starts from the approved wording. */
  startVersion: (key: string, id: string, content?: VersionContent) => Promise<PositionView>;
  saveVersion: (key: string, id: string, versionId: string, rowVersion: string, content: VersionContent) => Promise<PositionView>;
  submitVersion: (key: string, id: string, versionId: string, rowVersion: string) => Promise<PositionView>;
  /** `submissionNumber` is the one the page showed, so a version submitted again is never approved unread. */
  approveVersion: (key: string, id: string, versionId: string, rowVersion: string, submissionNumber: number) => Promise<PositionView>;
  returnVersion: (key: string, id: string, versionId: string, rowVersion: string, comment: string) => Promise<PositionView | ReturnReceipt>;
  returnVersionToDraft: (key: string, id: string, versionId: string, rowVersion: string, comment: string) => Promise<PositionView>;
  discardVersion: (key: string, id: string, versionId: string, rowVersion: string) => Promise<PositionView>;
}

export function createLibraryClient(options: BackendDoorOptions): LibraryClient {
  const send = libraryDoor("/api/v1/positions", options);
  const write = (key: string, path: string, body: unknown, ifMatch?: string, method = "POST") =>
    send(path, { method, headers: { "Idempotency-Key": key, ...(ifMatch === undefined ? {} : { "If-Match": ifMatch }) }, body });
  const version = (id: string, versionId: string, action = "") => `/${encodeURIComponent(id)}/versions/${encodeURIComponent(versionId)}${action}`;
  return {
    listPositions: async (query) => (await asRead(send(queryText({ ...query }), { method: "GET" }))) as PositionCardPage,
    searchPositions: async (keyword, cursor) => (await asRead(send("/search", { method: "POST", body: { keyword, ...(cursor === undefined ? {} : { cursor }) } }))) as PositionCardPage,
    getPosition: async (id) => (await asRead(send(`/${encodeURIComponent(id)}`, { method: "GET" }))) as PositionView,
    startVersion: async (key, id, content) => (await write(key, `/${encodeURIComponent(id)}/versions`, content)) as PositionView,
    saveVersion: async (key, id, versionId, rowVersion, content) => (await write(key, version(id, versionId), content, rowVersion, "PATCH")) as PositionView,
    submitVersion: async (key, id, versionId, rowVersion) => (await write(key, version(id, versionId, "/submit"), undefined, rowVersion)) as PositionView,
    approveVersion: async (key, id, versionId, rowVersion, submissionNumber) =>
      (await write(key, version(id, versionId, "/approve"), { submissionNumber }, rowVersion)) as PositionView,
    returnVersion: async (key, id, versionId, rowVersion, comment) => (await write(key, version(id, versionId, "/return"), { comment }, rowVersion)) as PositionView | ReturnReceipt,
    returnVersionToDraft: async (key, id, versionId, rowVersion, comment) =>
      (await write(key, version(id, versionId, "/return-to-draft"), { comment }, rowVersion)) as PositionView,
    discardVersion: async (key, id, versionId, rowVersion) => (await write(key, version(id, versionId, "/discard"), undefined, rowVersion)) as PositionView,
  };
}
