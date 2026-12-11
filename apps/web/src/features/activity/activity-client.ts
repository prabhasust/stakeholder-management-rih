// F-035 T043, T049 (FR-001, FR-005, FR-012, FR-014, NFR-INT-06; contracts/activity-bff.openapi.yaml): the activity screens' client. It
// calls only the backend-for-frontend's activity doors. Nothing here holds a secret, a role name or a decision about access: the
// backend decides, and a reply is shown as it is. A failure is thrown as F-013's RecordsProblem, so every screen shows the same words.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import { newRequestId } from "../../shared/request-id";
import type { components } from "./activity-types";

type Schemas = components["schemas"];
export type FeedPage = Schemas["FeedPage"];
export type FeedFilter = Schemas["FeedFilter"];
export type FeedItem = Schemas["FeedItem"];
export type FollowingPage = Schemas["FollowingPage"];
export type RecordSocial = Schemas["RecordSocial"];
export type FollowResult = Schemas["FollowResult"];
export type RecordActivityPage = Schemas["RecordActivityPage"];
export type ColleagueList = Schemas["ColleagueList"];
export type MentionResult = Schemas["MentionResult"];
export type MarkResult = Schemas["MarkResult"];
export type ItemKind = Schemas["ItemKind"];

/** The kinds a path names (the contract's `kind`); only the first three can be followed. */
export type FollowKind = "people" | "organisations" | "issues";

export interface ActivityClient {
  /** One page of the feed under one filter, newest first. The cursor is the one the previous page gave. */
  listFeed: (query: { filter: FeedFilter; cursor?: string; pageSize?: number }) => Promise<FeedPage>;
  /** One page of the records the caller follows and may open. */
  listFollowing: (query: { cursor?: string; pageSize?: number }) => Promise<FollowingPage>;
  /** Whether Follow and Mention a colleague are offered on a record, and whether the caller follows it. */
  getRecordSocial: (kind: string, id: string) => Promise<RecordSocial>;
  /** Follows or stops following a record. A new key goes with each click; a retry of the same click would use the same one. */
  followRecord: (kind: FollowKind, id: string) => Promise<FollowResult>;
  stopFollowing: (kind: FollowKind, id: string) => Promise<FollowResult>;
  /** One page of one record's changes of the last 30 days, newest first (the "Activity" tab). */
  listRecordActivity: (kind: string, id: string, query: { cursor?: string; pageSize?: number }) => Promise<RecordActivityPage>;
  /** Active colleagues whose name holds the typed text (2 to 100 characters), at most 20. */
  listColleagues: (text: string) => Promise<ColleagueList>;
  /** Mentions 1 to 10 colleagues, chosen from the list, on a record. No text goes with it. */
  sendMention: (kind: string, id: string, colleagues: readonly string[]) => Promise<MentionResult>;
  /** Marks a feed item as noted, or takes the caller's own mark away. */
  markNoted: (itemKind: ItemKind, itemId: string) => Promise<MarkResult>;
  removeNotedMark: (itemKind: ItemKind, itemId: string) => Promise<MarkResult>;
}

export function createActivityClient(options: BackendDoorOptions): ActivityClient {
  const send = backendDoor("/api/v1/activity", options);
  const followPath = (kind: FollowKind, id: string): string => `/records/${kind}/${encodeURIComponent(id)}/follow`;
  const change = (method: "PUT" | "DELETE") => async (kind: FollowKind, id: string): Promise<FollowResult> =>
    (await send(followPath(kind, id), { method, headers: { "Idempotency-Key": newRequestId() } })) as FollowResult;
  const markChange = (method: "PUT" | "DELETE") => async (itemKind: ItemKind, itemId: string): Promise<MarkResult> =>
    (await send(`/items/${itemKind}/${encodeURIComponent(itemId)}/noted`, { method, headers: { "Idempotency-Key": newRequestId() } })) as MarkResult;
  return {
    listFeed: async (query) => (await send(`/feed${queryText({ ...query })}`, { method: "GET" })) as FeedPage,
    listFollowing: async (query) => (await send(`/following${queryText({ ...query })}`, { method: "GET" })) as FollowingPage,
    getRecordSocial: async (kind, id) => (await send(`/records/${kind}/${encodeURIComponent(id)}/social`, { method: "GET" })) as RecordSocial,
    followRecord: change("PUT"),
    stopFollowing: change("DELETE"),
    listRecordActivity: async (kind, id, query) => (await send(`/records/${kind}/${encodeURIComponent(id)}${queryText({ ...query })}`, { method: "GET" })) as RecordActivityPage,
    listColleagues: async (text) => (await send(`/colleagues${queryText({ q: text })}`, { method: "GET" })) as ColleagueList,
    // A new key for each click: a second click is a second request, and the backend gives one notice per colleague a day.
    sendMention: async (kind, id, colleagues) => (await send(`/records/${kind}/${encodeURIComponent(id)}/mentions`, {
      method: "POST", headers: { "Idempotency-Key": newRequestId() }, body: { colleagues },
    })) as MentionResult,
    markNoted: markChange("PUT"),
    removeNotedMark: markChange("DELETE"),
  };
}
