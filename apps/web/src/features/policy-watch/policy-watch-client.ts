// The Policy watch screens' client (F-045 contracts/policy-watch-bff.openapi.yaml; NFR-INT-06). It calls only the backend-for-frontend.
// A read's failure is the records client's `RecordsProblem` (`backendDoor`); a change's failure is a `WatchProblemError`
// (policy-watch-write-door.ts), which keeps the reason and the two facts of `already_decided` that choose the screen's words.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { components } from "./policy-watch-types";
import { watchWriteDoor } from "./policy-watch-write-door";

type Schemas = components["schemas"];
export type WatchListPage = Schemas["WatchListPage"];
export type WatchListRow = Schemas["WatchListRow"];
export type WatchItemView = Schemas["WatchItemView"];
export type WatchItemKind = Schemas["WatchItemKind"];
export type ConsultationStatus = Schemas["ConsultationStatus"];
export type SuggestionDecision = Schemas["SuggestionDecision"];
export type WatchLinkRequest = Schemas["WatchLinkRequest"];
export type LinkedWatchItems = Schemas["LinkedWatchItems"];
export type WatchSort = "published-newest" | "closing-soonest" | "closing-latest";
/** The two kinds of record whose pages list linked watch items; the address names them in the plural. */
export type LinkedRecordKind = "issues" | "people";

/** What the list is asked for; a field left out is not sent. */
export interface WatchListQuery {
  kind?: WatchItemKind;
  organisation?: string;
  consultationStatus?: ConsultationStatus;
  sort?: WatchSort;
  cursor?: string;
}

export interface PolicyWatchClient {
  listItems: (query: WatchListQuery) => Promise<WatchListPage>;
  getItem: (id: string) => Promise<WatchItemView>;
  /** Accept or reject one suggestion. `idempotencyKey` is kept by the screen while the same change is sent again. */
  decideSuggestion: (idempotencyKey: string, itemId: string, decision: SuggestionDecision) => Promise<WatchItemView>;
  linkItem: (idempotencyKey: string, itemId: string, link: WatchLinkRequest) => Promise<WatchItemView>;
  /** Removes (archives) a link; `version` is the link's own, as the item page gave it. */
  removeLink: (idempotencyKey: string, itemId: string, linkId: string, version: string) => Promise<WatchItemView>;
  /** Records the receipt number of a submission lodged by hand at the portal. The hub only reads the portal; it never lodges (FR-011). */
  recordReceipt: (idempotencyKey: string, itemId: string, receiptId: string) => Promise<WatchItemView>;
  listLinked: (recordKind: LinkedRecordKind, recordId: string) => Promise<LinkedWatchItems>;
}

export const WATCH_PAGE_SIZE = 25;

export function createPolicyWatchClient(signIn: BackendDoorOptions): PolicyWatchClient {
  const read = backendDoor("/api/v1/policy-watch", signIn);
  const write = watchWriteDoor(signIn);
  const item = (id: string) => `/items/${encodeURIComponent(id)}`;
  return {
    listItems: (query) => read(`/items${queryText({ ...query, pageSize: WATCH_PAGE_SIZE })}`, { method: "GET" }) as Promise<WatchListPage>,
    getItem: (id) => read(item(id), { method: "GET" }) as Promise<WatchItemView>,
    decideSuggestion: async (idempotencyKey, itemId, decision) =>
      (await write(`${item(itemId)}/decisions`, { method: "POST", idempotencyKey, body: decision })) as WatchItemView,
    linkItem: async (idempotencyKey, itemId, link) => (await write(`${item(itemId)}/links`, { method: "POST", idempotencyKey, body: link })) as WatchItemView,
    removeLink: async (idempotencyKey, itemId, linkId, version) =>
      (await write(`${item(itemId)}/links/${encodeURIComponent(linkId)}`, { method: "DELETE", idempotencyKey, ifMatch: version })) as WatchItemView,
    recordReceipt: async (idempotencyKey, itemId, receiptId) =>
      (await write(`${item(itemId)}/receipts`, { method: "POST", idempotencyKey, body: { receiptId } })) as WatchItemView,
    listLinked: (recordKind, recordId) => read(`/linked-to/${recordKind}/${encodeURIComponent(recordId)}`, { method: "GET" }) as Promise<LinkedWatchItems>,
  };
}
