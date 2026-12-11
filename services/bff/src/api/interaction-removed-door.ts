// F-016 T035 (FR-035, G2 condition 1; contracts/interaction-bff.openapi.yaml listRemovedInteractions):
//   GET /api/v1/interactions/removed?removal=archived|soft-deleted[&pageSize=1..100][&cursor=...]
// The one place a removed interaction is listed, for a user who holds the right of that kind (F-006 delete with the
// condition archive or soft-delete). Anyone else is refused 403 and is shown nothing, not even that the list exists.
// The rows are read as the user, so F-006 limits them to the scope and level the user holds and to the drafts they own.
// Newest removal first, then id. The page is cut from the rows read, with a cursor bound to this query that names the
// last row shown.
import { refusal, decideAction } from "../../../../packages/access-model";
import { rememberDraftOwners } from "../access/access-reads";
import type { RoleLensChoice } from "../role-lens/lens-input";
import { checkedLens, recordsMatchingLens } from "../role-lens/lens-records";
import { interactionTypesOf } from "../interactions/interaction-types";
import { holdsRemovalRight, isRemoval, removedInteractionOf, REMOVAL_FIELDS } from "../interactions/removal";
import { createRegisterReader } from "../register/register-reads";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import { refusedAndLogged } from "./register-write-doors";
import { issueCursor, readCursor } from "./record-cursor";
import type { RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";
import { asOneRead, type InteractionDoorCall } from "./interaction-doors";

const CURSOR = /^[A-Za-z0-9_-]{1,2048}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_PAGE_SIZE = 25;
const MOST_PAGE_SIZE = 100;
/** The removed rows read for one list, so a list never loads without end. */
const MOST_REMOVED_READ = 5_000;

const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });

/** The query's parameters: each at most once, and no other. Undefined means the query is fine. */
function checkedQuery(query: URLSearchParams): { removal?: string; pageSize?: string; cursor?: string; internalRole?: string; externalRole?: string } | { field: string } {
  const values: Record<string, string> = {};
  for (const name of new Set(query.keys())) {
    if (!["removal", "pageSize", "cursor", "internalRole", "externalRole"].includes(name)) return { field: name.slice(0, 60) };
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
  // The role lens (F-015 CR-F015-01 B): role ids, checked against the role list once the user's right is known.
  const sentLens: Record<string, string> = {};
  for (const name of ["internalRole", "externalRole"] as const) {
    const sent = query[name];
    if (sent === undefined) continue;
    if (!UUID.test(sent)) return refused(name);
    sentLens[name] = sent.toLowerCase();
  }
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

  // A role that is of the wrong side, or no role, is refused here, before the removed rows are read.
  let lens: RoleLensChoice = { internalRole: null, externalRole: null };
  if (Object.keys(sentLens).length > 0) {
    const checked = await checkedLens(reader.request, sentLens);
    if (!checked.ok) return problemOf(checked.failure);
    if (!checked.value.ok) return refused(checked.value.field);
    lens = checked.value.lens;
  }
  const lensSet = lens.internalRole !== null || lens.externalRole !== null;

  // The cursor is the last row shown, not a count, so a restore between two pages skips nothing.
  // The lens is part of what it is for: a cursor made with one lens is refused with another.
  const cursorKey = services.cursorKey;
  const bound = { door: "interaction-removed", removal, pageSize, ...(lensSet ? { internalRole: lens.internalRole, externalRole: lens.externalRole } : {}) };
  let after: Place | undefined;
  if (query.cursor !== undefined) {
    const text = readCursor(cursorKey, query.cursor, bound);
    const [removedOn, id] = (text ?? "").split(" ");
    if (!removedOn || !id) return refused("cursor");
    after = { removedOn, id };
  }

  return asOneRead(reader, "listRemovedInteractions", async () => {
    try {
      const read = await reader.listAll("interaction", { includeArchived: true, removal, fields: REMOVAL_FIELDS }, MOST_REMOVED_READ / 100);
      if (!read.ok) return problemOf(read.failure);
      const types = await interactionTypesOf(reader);
      // The lens keeps the removed interactions a link the user may open gives the role to, before the page is cut.
      let linksComplete = true;
      let wanted = read.value.rows;
      if (lensSet) {
        rememberDraftOwners(reader.request, wanted.map((row) => ({ id: row.id, status: row.status, responsiblePerson: row.responsiblePerson })));
        const match = await recordsMatchingLens(reader.request, lens);
        if (!match.ok) return problemOf(match.failure);
        linksComplete = match.value.complete;
        wanted = wanted.filter((row) => match.value.ids!.has(row.id.toLowerCase()));
      }
      const newestFirst = wanted.map((row) => removedInteractionOf(row, types)).sort(byNewestRemoval);
      const rest = after === undefined ? newestFirst : newestFirst.filter((item) => byNewestRemoval(item, after!) > 0);
      const items = rest.slice(0, pageSize);
      const last = items.at(-1);
      const nextCursor = rest.length > pageSize && last !== undefined ? issueCursor(cursorKey, `${last.removedOn} ${last.id}`, bound) : undefined;
      // `complete` is false when there are more removed rows than one list reads.
      return { kind: "ok", body: { items, pageSize, complete: read.value.complete && linksComplete, ...(nextCursor === undefined ? {} : { nextCursor }) } };
    } catch (error) {
      if (error instanceof TimelineReadFailure) return problemOf(error.failure);
      throw error;
    }
  });
}

/** Where a row sits in the list. */
interface Place {
  removedOn: string;
  id: string;
}

/** Newest removal first, then id. */
function byNewestRemoval(first: Place, second: Place): number {
  if (first.removedOn !== second.removedOn) return first.removedOn < second.removedOn ? 1 : -1;
  return first.id === second.id ? 0 : first.id < second.id ? -1 : 1;
}
