// F-035 T048 (FR-012, FR-013, FR-014, FR-015; contracts/activity-bff.openapi.yaml): the two read doors of following.
//   GET /api/v1/activity/records/{kind}/{id}/social   getRecordSocial  whether Follow and Mention a colleague are offered
//   GET /api/v1/activity/following                     listFollowing    the records the caller follows and may open now
// Both read as the caller. A record that is missing and one the caller may not open give the same 404. A follow kept while
// the caller cannot open its record is neither listed nor counted (FR-013); it comes back when access does.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import { followId } from "../activity/activity-ids";
import { PATH_OF, nameOf } from "../activity/feed-items";
import { fieldsOf, type ItemTable } from "../activity/item-access";
import { FOLLOWED_CAP, type RecordRef } from "../activity/record-set";
import {
  checkedQuery, FOLLOWABLE_KINDS, notFound, ok, problemOfRead, readerOf, recordPathProblem, refused, tableOfKind, unavailable,
  type ActivityDoorCall, type ActivityDoorOutcome, type ActivityDoorServices,
} from "./activity-door-call";
import { issueCursor, readCursor } from "./record-cursor";

const DEFAULT_PAGE_SIZE = 20;
/** The store's `whereIn` takes at most this many ids in one read. */
const IDS_PER_BATCH = 100;
/** The kinds a person can follow; a commitment is owned, never followed (FR-002). */
const FOLLOWABLE_TABLES: readonly string[] = ["person", "organisation", "issue"];

/** GET /api/v1/activity/records/{kind}/{id}/social */
export async function getRecordSocialDoor(services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> {
  const badPath = recordPathProblem(call);
  if (badPath) return badPath;
  const query = checkedQuery(call.query, []);
  if (query.refusal) return query.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfRead(reader, storeFailure, "one");

  const table = tableOfKind(call.route.kind);
  const found = await reader.readOne(table, call.route.id!, []);
  if (!found.ok) return problemOfRead(reader, found.failure, "one");
  if (found.value === undefined) return notFound;

  const { scope, sensitivity } = found.value;
  // Both actions are the caller's own rows, so the decision is made on a row with the caller as its party.
  const mayMention = decideAction(user, "create", factsOf("mention", { author: user.hubUserId, scope, sensitivity })).allowed;
  if (!(FOLLOWABLE_KINDS as readonly string[]).includes(call.route.kind ?? "")) return ok({ follow: null, mayMention });
  const row = await reader.readOne("follow", followId({ follower: user.hubUserId, recordTable: table, record: found.value.id }), ["following"]);
  if (!row.ok) return problemOfRead(reader, row.failure, "one");
  const offered = decideAction(user, "create", factsOf("follow", { follower: user.hubUserId, scope, sensitivity })).allowed;
  return ok({ follow: { offered, following: row.value?.following === true }, mayMention });
}

/** The page size: 1 to 100, default 20. `undefined` when the value is outside that. */
function pageSizeOf(text: string | undefined): number | undefined {
  if (text === undefined) return DEFAULT_PAGE_SIZE;
  return /^\d{1,3}$/.test(text) && Number(text) >= 1 && Number(text) <= 100 ? Number(text) : undefined;
}

interface Followed { ref: RecordRef; row: StoredRecord; name: string; since: string }

/** The followed records the caller may open, read for their names and levels, by name then id. */
async function followedRecords(reader: NonNullable<ReturnType<typeof readerOf>>) {
  const me = (await reader.user()).hubUserId;
  // The caller's follows are read once. The records are then read as the caller (`listIn`), so a record the caller may not open
  // is simply not returned: one read gives both the names and the "may open" decision, and the owned set the feed needs is not read.
  const follows = await reader.listAll("follow", { where: { follower: me, following: true }, fields: ["follower", "recordTable", "record", "since", "following"] });
  if (!follows.ok) return follows;
  const mine = follows.value.rows.filter((row) => row.follower === me && FOLLOWABLE_TABLES.includes(String(row.recordTable)) && typeof row.record === "string");
  const sinceOf = new Map<string, string>();
  for (const row of mine) sinceOf.set(`${row.recordTable}:${row.record}`, typeof row.since === "string" ? row.since : "");
  // At most FOLLOWED_CAP records are considered; past that the answer says it is not complete (M-08).
  const considered = [...sinceOf.keys()].slice(0, FOLLOWED_CAP);

  const followed: Followed[] = [];
  for (const table of ["person", "organisation", "issue"] as const) {
    const ids = considered.filter((key) => key.startsWith(`${table}:`)).map((key) => key.slice(table.length + 1));
    for (let start = 0; start < ids.length; start += IDS_PER_BATCH) {
      const read = await reader.listIn(table, "id", ids.slice(start, start + IDS_PER_BATCH), { fields: fieldsOf(table as ItemTable), includeArchived: true });
      if (!read.ok) return read;
      for (const row of read.value) followed.push({ ref: { table, id: row.id }, row, name: nameOf(table, row), since: sinceOf.get(`${table}:${row.id}`) ?? "" });
    }
  }
  followed.sort((first, second) => first.name.localeCompare(second.name) || first.ref.id.localeCompare(second.ref.id));
  return { ok: true as const, value: { followed, complete: follows.value.complete && sinceOf.size <= FOLLOWED_CAP } };
}

/** GET /api/v1/activity/following */
export async function listFollowingDoor(services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, ["pageSize", "cursor"]);
  if (refusal) return refusal;
  const pageSize = pageSizeOf(values.pageSize);
  if (pageSize === undefined) return refused("pageSize");
  if (values.cursor !== undefined && (values.cursor.length < 1 || values.cursor.length > 2048)) return refused("cursor");
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;

  // A cursor is bound to this query, so it cannot be used with another page size. It holds the id of the last record sent.
  const bound = { door: "activity-following", pageSize };
  let after: string | undefined;
  if (values.cursor !== undefined) {
    after = readCursor(services.cursorKey, values.cursor, bound);
    if (after === undefined) return refused("cursor");
  }

  await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfRead(reader, storeFailure, "many");
  const read = await followedRecords(reader);
  if (!read.ok) return problemOfRead(reader, read.failure, "many");

  const { followed, complete } = read.value;
  const start = after === undefined ? 0 : followed.findIndex((one) => one.ref.id === after) + 1;
  // A cursor naming a record that is no longer followed starts nowhere: it is refused, never answered from the top.
  if (after !== undefined && start === 0) return refused("cursor");
  const page = followed.slice(start, start + pageSize);
  const last = page[page.length - 1];
  return ok({
    records: page.map((one) => ({
      record: { kind: one.ref.table, id: one.ref.id, name: one.name, path: PATH_OF[one.ref.table](one.ref.id) },
      sensitivity: one.row.sensitivity, since: one.since,
    })),
    complete,
    nextCursor: start + pageSize < followed.length && last !== undefined ? issueCursor(services.cursorKey, last.ref.id, bound) : null,
  });
}
