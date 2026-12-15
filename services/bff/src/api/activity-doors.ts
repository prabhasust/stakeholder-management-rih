// F-035 T033 (FR-026; contracts/activity-bff.openapi.yaml): the activity routes, and which function serves each operation.
// Every route lives under /api/v1/activity. A method and path the contract does not declare is not routed at all (the server
// answers it as it answers any unknown route), so there is no second way in. The doors themselves are built by the tasks
// that name them; an operation with no door yet answers 501, and tests/support/activity-doors.ts lists exactly those.
import { decideAction } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import { searchColleagues } from "../activity/colleagues";
import { WHO_CAN_SEE_FALLBACK } from "../config/environment-profile";
import { cursorKeyOf, feedPageOf, keyOfCursor, recordPageOf, type FeedFilter, type PageContext } from "../activity/feed-page";
import { accessOfNamedUser, mayOpen } from "../register/owners";
import {
  checkedQuery, notFound, ok, problemOfRead, readerOf, recordPathProblem, refused, refusedFor, tableOfKind, unavailable,
  type ActivityDoor, type ActivityDoorCall, type ActivityDoorOutcome, type ActivityDoorServices, type ActivityOperation, type ActivityRoute,
} from "./activity-door-call";
import { followRecordDoor, stopFollowingDoor } from "./activity-write-doors";
import { getRecordSocialDoor, listFollowingDoor } from "./activity-social-doors";
import { markNotedDoor, removeNotedMarkDoor } from "./activity-noted-doors";
import { sendMentionDoor } from "./activity-mention-doors";
import { issueCursor, readCursor } from "./record-cursor";

export type { ActivityDoorOutcome, ActivityDoorServices, ActivityRoute } from "./activity-door-call";

const BASE = "/api/v1/activity";
const SEGMENT = "([^/]+)";

/** Method, path under the base and operation, in the contract's order. The fixed paths come before the ones with values. */
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: ActivityOperation; names: ReadonlyArray<keyof Omit<ActivityRoute, "operation">> }> = [
  { method: "GET", pattern: /^\/feed$/, operation: "listFeed", names: [] },
  { method: "GET", pattern: /^\/following$/, operation: "listFollowing", names: [] },
  { method: "GET", pattern: /^\/colleagues$/, operation: "listColleagues", names: [] },
  { method: "GET", pattern: new RegExp(`^/records/${SEGMENT}/${SEGMENT}$`), operation: "listRecordActivity", names: ["kind", "id"] },
  { method: "GET", pattern: new RegExp(`^/records/${SEGMENT}/${SEGMENT}/social$`), operation: "getRecordSocial", names: ["kind", "id"] },
  { method: "PUT", pattern: new RegExp(`^/records/${SEGMENT}/${SEGMENT}/follow$`), operation: "followRecord", names: ["kind", "id"] },
  { method: "DELETE", pattern: new RegExp(`^/records/${SEGMENT}/${SEGMENT}/follow$`), operation: "stopFollowing", names: ["kind", "id"] },
  { method: "POST", pattern: new RegExp(`^/records/${SEGMENT}/${SEGMENT}/mentions$`), operation: "sendMention", names: ["kind", "id"] },
  { method: "PUT", pattern: new RegExp(`^/items/${SEGMENT}/${SEGMENT}/noted$`), operation: "markNoted", names: ["itemKind", "itemId"] },
  { method: "DELETE", pattern: new RegExp(`^/items/${SEGMENT}/${SEGMENT}/noted$`), operation: "removeNotedMark", names: ["itemKind", "itemId"] },
];

/** The activity operation a request names, or undefined for any method and path the contract does not declare. */
export function activityRouteOf(method: string | undefined, path: string): ActivityRoute | undefined {
  if (method === undefined || !path.startsWith(`${BASE}/`)) return undefined;
  const rest = path.slice(BASE.length);
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(rest);
    if (!match) continue;
    const found: ActivityRoute = { operation: route.operation };
    route.names.forEach((name, index) => { found[name] = match[index + 1]; });
    return found;
  }
  return undefined;
}

/** Only `sendMention` has a request body; the other four changes carry everything in the path (the contract). */
export const activityOperationTakesBody = (operation: ActivityOperation): boolean => operation === "sendMention";

const DEFAULT_PAGE_SIZE = 20;
const FILTERS: readonly FeedFilter[] = ["all", "followed", "owned", "mentioned"];

/** The feed's page size: 1 to 100, default 20 (data-model.md section 4). `undefined` when the value is outside that. */
function pageSizeOf(text: string | undefined): number | undefined {
  if (text === undefined) return DEFAULT_PAGE_SIZE;
  return /^\d{1,3}$/.test(text) && Number(text) >= 1 && Number(text) <= 100 ? Number(text) : undefined;
}

/** GET /api/v1/activity/feed: one page of the caller's feed, newest first. */
export async function listFeedDoor(services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, ["filter", "pageSize", "cursor"]);
  if (refusal) return refusal;
  const filter = (values.filter ?? "all") as FeedFilter;
  if (!FILTERS.includes(filter)) return refused("filter");
  const pageSize = pageSizeOf(values.pageSize);
  if (pageSize === undefined) return refused("pageSize");
  if (values.cursor !== undefined && (values.cursor.length < 1 || values.cursor.length > 2048)) return refused("cursor");
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;

  // A cursor is bound to this query, so it cannot be used with another filter or page size.
  const bound = { door: "activity-feed", filter, pageSize };
  let after;
  if (values.cursor !== undefined) {
    const text = readCursor(services.cursorKey, values.cursor, bound);
    after = text === undefined ? undefined : keyOfCursor(text);
    if (after === undefined) return refused("cursor");
  }

  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfRead(reader, storeFailure, "many");
  const page = await feedPageOf(pageContextOf(services, reader, user.hubUserId), { filter, pageSize, after, now: services.now?.() ?? new Date() });
  if (!page.ok) return problemOfRead(reader, page.failure, "many");
  const { items, windowStart, complete, next } = page.value;
  return ok({ items, filter, windowStart, complete, nextCursor: next === undefined ? null : issueCursor(services.cursorKey, cursorKeyOf(next), bound) });
}

/** What the feed and a record's tab both need to build their items: who is asking and how to judge a colleague's access. */
function pageContextOf(services: ActivityDoorServices, reader: NonNullable<ReturnType<typeof readerOf>>, me: string): PageContext {
  return {
    reader, me, whoCanSee: services.whoCanSee ?? (() => WHO_CAN_SEE_FALLBACK),
    mayColleagueOpen: (colleague, table, row) => services.groupsOfNamedUser !== undefined
      && mayOpen(accessOfNamedUser(services.groupsOfNamedUser, reader.request.settings, colleague), factsOf(table, row)),
  };
}

/** GET /api/v1/activity/records/{kind}/{id}: one page of one record's changes (the "Activity" tab). */
export async function listRecordActivityDoor(services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> {
  const badPath = recordPathProblem(call);
  if (badPath) return badPath;
  const { values, refusal } = checkedQuery(call.query, ["pageSize", "cursor"]);
  if (refusal) return refusal;
  const pageSize = pageSizeOf(values.pageSize);
  if (pageSize === undefined) return refused("pageSize");
  if (values.cursor !== undefined && (values.cursor.length < 1 || values.cursor.length > 2048)) return refused("cursor");
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;

  const table = tableOfKind(call.route.kind);
  const id = call.route.id!;
  // A cursor is bound to this record and page size, so it cannot be carried to another record's tab.
  const bound = { door: "activity-record", table, id, pageSize };
  let after;
  if (values.cursor !== undefined) {
    const text = readCursor(services.cursorKey, values.cursor, bound);
    after = text === undefined ? undefined : keyOfCursor(text);
    if (after === undefined) return refused("cursor");
  }

  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfRead(reader, storeFailure, "many");
  // The record is read as the caller first: a missing, a hidden and a removed record are the same 404 (FR-008, FR-009).
  const found = await reader.readOne(table, id, []);
  if (!found.ok) return problemOfRead(reader, found.failure, "one");
  if (found.value === undefined || found.value.removal === "soft-deleted") return notFound;

  const page = await recordPageOf(pageContextOf(services, reader, user.hubUserId), { record: { table, id }, pageSize, after, now: services.now?.() ?? new Date() });
  if (!page.ok) return problemOfRead(reader, page.failure, "many");
  const { items, windowStart, next } = page.value;
  return ok({ items, windowStart, nextCursor: next === undefined ? null : issueCursor(services.cursorKey, cursorKeyOf(next), bound) });
}

/** GET /api/v1/activity/colleagues?q=: active colleagues whose name holds the typed text, for the mention picker. */
export async function listColleaguesDoor(services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, ["q"]);
  if (refusal) return refusal;
  const typed = values.q;
  // The contract: 2 to 100 characters, and required.
  if (typed === undefined || typed.trim().length < 2 || typed.length > 100) return refused("q");
  const reader = readerOf(services, call);
  if (!reader || services.groupsOfNamedUser === undefined) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfRead(reader, storeFailure, "many");
  // Who may mention is who may create a mention row of their own, judged on a hub-wide, general row.
  if (!decideAction(user, "create", factsOf("mention", { author: user.hubUserId, scope: "hub-wide", sensitivity: "general" })).allowed) return refusedFor("not_allowed");
  const found = await searchColleagues(reader, services.groupsOfNamedUser, user.hubUserId, typed);
  if (!found.ok) return problemOfRead(reader, found.failure, "many");
  return ok({ colleagues: found.value });
}

/** The doors that are built. An operation missing here answers 501 (`not_built`). */
export const BUILT_ACTIVITY_DOORS: Partial<Record<ActivityOperation, ActivityDoor>> = {
  listColleagues: listColleaguesDoor,
  sendMention: sendMentionDoor,
  listFeed: listFeedDoor,
  listRecordActivity: listRecordActivityDoor,
  listFollowing: listFollowingDoor,
  getRecordSocial: getRecordSocialDoor,
  followRecord: followRecordDoor,
  stopFollowing: stopFollowingDoor,
  markNoted: markNotedDoor,
  removeNotedMark: removeNotedMarkDoor,
};

export async function serveActivityDoor(services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> {
  const door = BUILT_ACTIVITY_DOORS[call.route.operation];
  return door ? door(services, call) : { kind: "not_built" };
}
