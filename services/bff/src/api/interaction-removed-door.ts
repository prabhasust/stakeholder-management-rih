// F-016 T035 (FR-035, G2 condition 1; contracts/interaction-bff.openapi.yaml listRemovedInteractions):
//   GET /api/v1/interactions/removed?removal=archived|soft-deleted[&pageSize=1..100][&cursor=...]
// The one place a removed interaction is listed, for a user who holds the right of that kind (F-006 delete with the
// condition archive or soft-delete). Anyone else is refused 403 and is shown nothing, not even that the list exists.
// The rows are read as the user, so F-006 limits them to the scope and level the user holds and to the drafts they own.
// Newest removal first, then id. The page is cut from the rows read, with a cursor bound to this query, as the
// register's reference-value list does.
import { refusal, decideAction } from "../../../../packages/access-model";
import { interactionTypesOf } from "../interactions/interaction-types";
import { holdsRemovalRight, isRemoval, removedInteractionOf, REMOVAL_FIELDS } from "../interactions/removal";
import { createRegisterReader } from "../register/register-reads";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import { refusedAndLogged } from "./register-write-doors";
import { issueCursor, readCursor } from "./record-cursor";
import type { RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";
import type { InteractionDoorCall } from "./interaction-doors";

const CURSOR = /^[A-Za-z0-9_-]{1,2048}$/;
const DEFAULT_PAGE_SIZE = 25;
const MOST_PAGE_SIZE = 100;
/** The removed rows read for one list, so a list never loads without end. */
const MOST_REMOVED_READ = 5_000;

const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });

/** The query's parameters: each at most once, and no other. Undefined means the query is fine. */
function checkedQuery(query: URLSearchParams): { removal?: string; pageSize?: string; cursor?: string } | { field: string } {
  const values: Record<string, string> = {};
  for (const name of new Set(query.keys())) {
    if (name !== "removal" && name !== "pageSize" && name !== "cursor") return { field: name.slice(0, 60) };
    if (query.getAll(name).length > 1) return { field: name };
    values[name] = query.get(name)!;
  }
  return values;
}

export async function listRemovedInteractionsDoor(
  services: RegisterDoorServices, call: InteractionDoorCall & { query: URLSearchParams },
): Promise<RegisterDoorOutcome> {
  const query = checkedQuery(call.query);
  if ("field" in query) return refused(query.field);
  if (!isRemoval(query.removal)) return refused("removal");
  const removal = query.removal;
  let pageSize = DEFAULT_PAGE_SIZE;
  if (query.pageSize !== undefined) {
    const asked = /^\d{1,3}$/.test(query.pageSize) ? Number(query.pageSize) : 0;
    if (asked < 1 || asked > MOST_PAGE_SIZE) return refused("pageSize");
    pageSize = asked;
  }
  if (query.cursor !== undefined && !CURSOR.test(query.cursor)) return refused("cursor");
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader || services.cursorKey === undefined) return { kind: "problem", problem: { kind: "unavailable" } };

  const problemOf = (failure: Parameters<typeof problemOfStoreFailure>[0]): RegisterDoorOutcome =>
    ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "many") });
  const user = await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure !== undefined) return problemOf(settingsFailure);
  if (!holdsRemovalRight(user, removal)) {
    return refusedAndLogged(reader, "listRemovedInteractions", "delete", "interaction", refusal("action_not_allowed"));
  }

  let offset = 0;
  const bound = { door: "interaction-removed", removal, pageSize };
  if (query.cursor !== undefined) {
    const text = readCursor(services.cursorKey, query.cursor, bound);
    if (text === undefined || !/^\d{1,5}$/.test(text)) return refused("cursor");
    offset = Number(text);
  }

  try {
    const read = await reader.listAll("interaction", { includeArchived: true, removal, fields: REMOVAL_FIELDS }, MOST_REMOVED_READ / 100);
    if (!read.ok) return problemOf(read.failure);
    const types = await interactionTypesOf(reader);
    const newestFirst = read.value.rows
      .map((row) => removedInteractionOf(row, types))
      .sort((first, second) => (first.removedOn < second.removedOn ? 1 : first.removedOn > second.removedOn ? -1 : first.id < second.id ? -1 : 1));
    const nextOffset = offset + pageSize;
    const nextCursor = nextOffset < newestFirst.length ? issueCursor(services.cursorKey, String(nextOffset), bound) : undefined;
    return { kind: "ok", body: { items: newestFirst.slice(offset, nextOffset), pageSize, ...(nextCursor === undefined ? {} : { nextCursor }) } };
  } catch (error) {
    if (error instanceof TimelineReadFailure) return problemOf(error.failure);
    throw error;
  }
}
