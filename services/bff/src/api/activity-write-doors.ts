// F-035 T048 (FR-012, FR-013, FR-014, FR-023, FR-026; contracts/activity-bff.openapi.yaml; data-model.md sections 1.2, 5, 6):
// following a record and stopping. The steps run in a fixed order so a refusal never says more than it should:
//   1 the path (a followable kind and a uuid) and the Idempotency-Key header, 400 naming the first at fault;
//   2 the record read as the caller: a missing and a hidden one are the same 404, and nothing is saved (FR-013). Stopping is
//     the one exception: a follow the caller already holds can always be ended, whether or not they may still open the record;
//   3 F-006's decision for the `follow` row with the caller as its party (a role without the right to view business records
//     is refused 403, logged by F-006);
//   4 the same key used for another record is 409 (the kept replies are per record, so this is checked on its own);
//   5 the kept reply of an earlier send, or the change: logged first, then one create or one update of the one row.
// The row's id is a UUID v5 of the follower and the record, so a repeat, a retry, a second tab and two parallel requests meet
// the same row. A stopped follow is the same row with `following: false`; it is never deleted.
import { createHash } from "node:crypto";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { followId } from "../activity/activity-ids";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged } from "./register-write-doors";
import {
  checkedQuery, FOLLOWABLE_KINDS, notFound, ok, problemOfRead, recordPathProblem, tableOfKind, unavailable,
  type ActivityDoorCall, type ActivityDoorOutcome, type ActivityDoorServices,
} from "./activity-door-call";

const now = (services: ActivityDoorServices): Date => services.now?.() ?? new Date();
// What a key was first used for is kept under this name beside the key's reply (the register's kept-reply rule decides only a
// repeat of the same request, so the same key sent for another record is found out here).
const TARGET_OF_KEY = "follow target";
const FOLLOW_FIELDS = ["following", "since", "stoppedOn"];

interface FollowState { following: boolean; since: string | null; stoppedOn: string | null }

/** The reply for a row: `since` while following, `stoppedOn` once stopped, the other null (the contract's FollowResult). */
const stateOf = (row: StoredRecord): FollowState => {
  const following = row.following === true;
  return {
    following,
    since: following && typeof row.since === "string" ? row.since : null,
    stoppedOn: !following && typeof row.stoppedOn === "string" ? row.stoppedOn : null,
  };
};

/** The follow row of this caller and record, read as the caller (the store gives a party-only row to its party alone). */
const followRowOf = (reader: NonNullable<Awaited<ReturnType<typeof readyReader>>>, id: string) => reader.readOne("follow", id, FOLLOW_FIELDS);

/**
 * One follow or stop. `wanted` is the state the caller asks for. A stop sets `stoppedOn` and keeps `since` out of the reply;
 * a follow sets `since` and clears `stoppedOn` (data-model.md section 1.2).
 */
async function changeFollow(services: ActivityDoorServices, call: ActivityDoorCall, wanted: boolean): Promise<ActivityDoorOutcome> {
  const badPath = recordPathProblem(call, FOLLOWABLE_KINDS);
  if (badPath) return badPath;
  const query = checkedQuery(call.query, []);
  if (query.refusal) return query.refusal;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);

  const table = tableOfKind(call.route.kind) as "person" | "organisation" | "issue";
  const record = call.route.id!;
  const rowId = followId({ follower: user.hubUserId, recordTable: table, record });
  const action = wanted ? "create" : "edit";

  const found = await reader.readOne(table, record, []);
  if (!found.ok) return problemOfRead(reader, found.failure, "one");
  const earlier = await followRowOf(reader, rowId);
  if (!earlier.ok) return problemOfRead(reader, earlier.failure, "one");
  // Following needs a record the caller may open. Stopping needs only the follow itself, so a hidden record with no follow
  // of theirs is the one 404, and a hidden record with a follow is ended.
  if (found.value === undefined && (wanted || earlier.value === undefined)) return notFound;

  // The follow takes the record's scope and level; a hidden record's follow is judged as a hub-wide, general row, because
  // all the rule has left to decide is the caller's right to view business records.
  const facts = factsOf("follow", {
    follower: user.hubUserId, scope: found.value?.scope ?? "hub-wide", sensitivity: found.value?.sensitivity ?? "general",
  });
  const decision = decideAction(user, action, facts);
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, action, "follow", decision);

  const target = createHash("sha256").update(`${call.route.operation} ${table} ${record}`).digest("hex");
  const sentBefore = services.replies!.kept.replayOf(call.claims.oid, TARGET_OF_KEY, idempotency.key);
  if (sentBefore?.kind === "ok" && (sentBefore.body as { target: string }).target !== target) return { kind: "problem", problem: { kind: "conflict", field: "Idempotency-Key" } };

  return once(services, { claims: call.claims, route: { operation: call.route.operation, id: record } }, idempotency.key, async () => {
    const result = await applyFollow(services, reader, { table, record, rowId, follower: user.hubUserId, wanted, operation: call.route.operation, earlier: earlier.value });
    if (result.kind === "ok") services.replies!.kept.keep(call.claims.oid, TARGET_OF_KEY, idempotency.key, { kind: "ok", body: { target } });
    return result;
  });
}

interface FollowChange { table: string; record: string; rowId: string; follower: string; wanted: boolean; operation: string; earlier: StoredRecord | undefined }

/** Writes the follow row if it is not already as asked, then answers the state read back. */
async function applyFollow(services: ActivityDoorServices, reader: NonNullable<Awaited<ReturnType<typeof readyReader>>>, change: FollowChange): Promise<ActivityDoorOutcome> {
  // Two tries: a second request may create the row, or change its version, between our read and our write (data-model.md section 6).
  for (let attempt = 0; attempt < 2; attempt += 1) {
    // The first try uses the row the door already read for its access decision (one store call fewer, NFR-PERF-02). If it has
    // changed since, the write's version check gives a conflict and the second try reads it again.
    const current = attempt === 0 ? { ok: true as const, value: change.earlier } : await followRowOf(reader, change.rowId);
    if (!current.ok) return problemOfRead(reader, current.failure, "one");
    const row = current.value;
    if (row === undefined && !change.wanted) return ok({ following: false, since: null, stoppedOn: null });
    if (row !== undefined && (row.following === true) === change.wanted) return ok(stateOf(row));

    const instant = now(services).toISOString();
    const changes = change.wanted ? { following: true, since: instant, stoppedOn: null } : { following: false, stoppedOn: instant };
    const written = await withChangeLogged(reader.request, row === undefined
      ? {
        operation: change.operation, action: "create", storeTable: storeTableOf("follow"), id: undefined, newIdOf: () => change.rowId,
        call: () => reader.request.store.createRecord("follow", { follower: change.follower, recordTable: change.table, record: change.record, ...changes }, change.rowId),
      }
      : {
        operation: change.operation, action: "edit", storeTable: storeTableOf("follow"), id: row.id,
        call: () => reader.request.store.updateRecord("follow", row.id, row.version, changes),
      });
    if (written.status === "success") return ok({ following: change.wanted, since: change.wanted ? instant : null, stoppedOn: change.wanted ? null : instant });
    // A conflict is the other request having written first: read again and answer the state found.
    if (written.error.category !== "conflict") return problemOfWrite(reader, written);
  }
  return problem("conflict");
}

/** PUT /api/v1/activity/records/{kind}/{id}/follow */
export const followRecordDoor = (services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> => changeFollow(services, call, true);

/** DELETE /api/v1/activity/records/{kind}/{id}/follow */
export const stopFollowingDoor = (services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> => changeFollow(services, call, false);
