// F-035 T064 (FR-019, FR-020, FR-023, FR-026; contracts/activity-bff.openapi.yaml; data-model.md sections 1.4, 5, 6):
// marking a feed item "Noted" and taking the mark away. The steps run in a fixed order so a refusal never says more than it should:
//   1 the path (a known item kind and a uuid) and the Idempotency-Key header, 400 naming the first at fault;
//   2 the item found as the caller: missing, outside the 30-day window and hidden are the same 404, and nothing is saved;
//   3 a mark on the caller's own change or own mention is 400 `item` (nobody notes their own work);
//   4 F-006's decision for the `noted-mark` row with the caller as its party, logged by F-006 when refused;
//   5 the same key used for another item or the other action is 409;
//   6 the kept reply of an earlier send, or the change: logged first, then one create or one update of the one row.
// The row's id is a UUID v5 of the caller and the item, so a repeat, a retry and a second tab meet the same row. A mark taken
// away is the same row with `noted: false`, and a mark made again sets `notedOn` anew; a row is never deleted.
// `itemAuthor` comes from the item, never from the request, so a caller cannot choose who sees "Noted by".
import { createHash } from "node:crypto";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { notedMarkId } from "../activity/activity-ids";
import { findItem, isItemKind, type FoundItem } from "../activity/item-find";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged } from "./register-write-doors";
import {
  checkedQuery, notFound, ok, problemOfRead, refused, refusedFor, unavailable, UUID,
  type ActivityDoorCall, type ActivityDoorOutcome, type ActivityDoorServices,
} from "./activity-door-call";

type Reader = NonNullable<Awaited<ReturnType<typeof readyReader>>>;

const now = (services: ActivityDoorServices): Date => services.now?.() ?? new Date();
// What a key was first used for is kept under this name beside the key's reply, so the same key sent for another item is found out.
const TARGET_OF_KEY = "noted target";
const MARK_FIELDS = ["noted", "notedOn"];

const markRowOf = (reader: Reader, id: string) => reader.readOne("noted-mark", id, MARK_FIELDS);

interface MarkChange { item: FoundItem; kind: string; itemId: string; rowId: string; me: string; wanted: boolean; operation: string }

/** Writes the mark if it is not already as asked, then answers the state. A second request may write first, so it tries twice. */
async function applyMark(services: ActivityDoorServices, reader: Reader, change: MarkChange): Promise<ActivityDoorOutcome> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const current = await markRowOf(reader, change.rowId);
    if (!current.ok) return problemOfRead(reader, current.failure, "one");
    const row: StoredRecord | undefined = current.value;
    if (row === undefined && !change.wanted) return ok({ noted: false, notedOn: null });
    if (row !== undefined && (row.noted === true) === change.wanted) return ok({ noted: change.wanted, notedOn: change.wanted ? String(row.notedOn) : null });

    const instant = now(services).toISOString();
    const changes = { noted: change.wanted, ...(change.wanted ? { notedOn: instant } : {}) };
    const { entry } = change.item;
    const written = await withChangeLogged(reader.request, row === undefined
      ? {
        operation: change.operation, action: "create", storeTable: storeTableOf("noted-mark"), id: undefined, newIdOf: () => change.rowId,
        call: () => reader.request.store.createRecord("noted-mark", {
          notedBy: change.me, itemAuthor: change.item.author, itemKind: change.kind, itemId: change.itemId,
          recordTable: entry.record.table, record: entry.record.id, ...changes,
        }, change.rowId),
      }
      : {
        operation: change.operation, action: "edit", storeTable: storeTableOf("noted-mark"), id: row.id,
        call: () => reader.request.store.updateRecord("noted-mark", row.id, row.version, changes),
      });
    if (written.status === "success") return ok({ noted: change.wanted, notedOn: change.wanted ? instant : null });
    // A conflict is the other request having written first: read again and answer the state found.
    if (written.error.category !== "conflict") return problemOfWrite(reader, written);
  }
  return problem("conflict");
}

/** One mark or one taking-away. `wanted` is the state the caller asks for. */
async function changeMark(services: ActivityDoorServices, call: ActivityDoorCall, wanted: boolean): Promise<ActivityDoorOutcome> {
  const { itemKind = "", itemId = "" } = call.route;
  if (!isItemKind(itemKind)) return refused("itemKind");
  if (!UUID.test(itemId)) return refused("itemId");
  const query = checkedQuery(call.query, []);
  if (query.refusal) return query.refusal;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);

  const found = await findItem(reader, user.hubUserId, itemKind, itemId, now(services));
  if (!found.ok) return problemOfRead(reader, found.failure, "one");
  if (found.value === undefined) return notFound;
  const item = found.value;
  if (wanted && item.author === user.hubUserId) return refusedFor("own_item");

  const rowId = notedMarkId({ notedBy: user.hubUserId, itemKind, itemId });
  const earlier = await markRowOf(reader, rowId);
  if (!earlier.ok) return problemOfRead(reader, earlier.failure, "one");
  const action = earlier.value === undefined ? "create" : "edit";
  const decision = decideAction(user, action, factsOf("noted-mark", {
    notedBy: user.hubUserId, itemAuthor: item.author ?? undefined, scope: item.scope, sensitivity: item.sensitivity,
  }));
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, action, "noted-mark", decision);

  const target = createHash("sha256").update(`${call.route.operation} ${itemKind} ${itemId}`).digest("hex");
  const sentBefore = services.replies!.kept.replayOf(call.claims.oid, TARGET_OF_KEY, idempotency.key);
  if (sentBefore?.kind === "ok" && (sentBefore.body as { target: string }).target !== target) return { kind: "problem", problem: { kind: "conflict", field: "Idempotency-Key" } };

  return once(services, { claims: call.claims, route: { operation: call.route.operation, id: itemId } }, idempotency.key, async () => {
    const result = await applyMark(services, reader, { item, kind: itemKind, itemId, rowId, me: user.hubUserId, wanted, operation: call.route.operation });
    if (result.kind === "ok") services.replies!.kept.keep(call.claims.oid, TARGET_OF_KEY, idempotency.key, { kind: "ok", body: { target } });
    return result;
  });
}

/** PUT /api/v1/activity/items/{itemKind}/{itemId}/noted */
export const markNotedDoor = (services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> => changeMark(services, call, true);

/** DELETE /api/v1/activity/items/{itemKind}/{itemId}/noted */
export const removeNotedMarkDoor = (services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> => changeMark(services, call, false);
