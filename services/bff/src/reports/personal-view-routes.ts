// F-027's five personal-view routes (contracts/reports-bff.openapi.yaml; FR-021 to FR-023; data-model section 8):
//   GET    /api/v1/personal-views?listId=     listPersonalViews
//   POST   /api/v1/personal-views             createPersonalView
//   GET    /api/v1/personal-views/{id}        getPersonalView
//   PATCH  /api/v1/personal-views/{id}        updatePersonalView
//   DELETE /api/v1/personal-views/{id}        deletePersonalView (archived, never listed again)
//
// A personal view is its owner's alone: F-006's access model and the store both narrow the table to the owner (F-018's
// owner-only rule), so another user's view, an archived one and a missing one all answer the same 404.
// A change takes an Idempotency-Key and an If-Match version (a stale one is 412). A repeat is decided first: a caller
// who may no longer make the change is refused and logged, and only then is the first reply given again.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { kindClassOf } from "../../../../packages/access-model";
import { archiveRecord, createRecord, updateRecord } from "../access/access-changes";
import { readOne } from "../access/access-reads";
import { roleStep } from "../access/access-request";
import { storeTableOf } from "../access/record-facts";
import type { RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";
import { problemOfStoreFailure } from "../api/register-problems";
import { keyOf, once, problemOfWrite, readyReader, refused, refusedAndLogged, unavailable, versionOf } from "../api/register-write-doors";
import { checkedQuery } from "../api/risk-door-call";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { RegisterReader } from "../register/register-reads";
import { isListId, isViewId, viewChangeOf, viewCreateOf, type SavedFilter, type ViewValues } from "./personal-view-input";

type ChangeRoute =
  | { operation: "createPersonalView" }
  | { operation: "updatePersonalView" | "deletePersonalView"; id: string };

export type PersonalViewRoute = { operation: "listPersonalViews" } | { operation: "getPersonalView"; id: string } | ChangeRoute;

const ADDRESS = /^\/api\/v1\/personal-views(?:\/([^/]+))?$/;
const COLLECTION_OPERATIONS = { GET: "listPersonalViews", POST: "createPersonalView" } as const;
const ONE_OPERATIONS = { GET: "getPersonalView", PATCH: "updatePersonalView", DELETE: "deletePersonalView" } as const;
const MOST_VIEWS_OF_A_LIST = 50;

/** The route an address names; undefined for an address or method this feature does not serve. */
export function personalViewRouteOf(method: string, pathname: string): PersonalViewRoute | undefined {
  const match = ADDRESS.exec(pathname);
  if (!match) return undefined;
  const id = match[1];
  if (id === undefined) {
    const operation = COLLECTION_OPERATIONS[method as keyof typeof COLLECTION_OPERATIONS];
    return operation && ({ operation } as PersonalViewRoute);
  }
  const operation = ONE_OPERATIONS[method as keyof typeof ONE_OPERATIONS];
  return operation && ({ operation, id } as PersonalViewRoute);
}

export interface PersonalViewCall {
  route: PersonalViewRoute;
  query: URLSearchParams;
  claims: VerifiedClaims;
  requestId: string;
  body?: unknown;
  headers: { idempotencyKey?: string; ifMatch?: string };
}

interface PersonalView extends ViewValues {
  id: string;
  version: string;
  listId: string;
}

const ok = (body: unknown): RegisterDoorOutcome => ({ kind: "ok", body });
const failed = (failure: ConnectorFailureResult, shape: "one" | "many"): RegisterDoorOutcome =>
  ({ kind: "problem", problem: problemOfStoreFailure(failure, shape) });
const notFound: RegisterDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };
/** A name already used. The field is what tells the server to answer 409 and not the 412 of a stale version. */
const nameTaken: RegisterDoorOutcome = { kind: "problem", problem: { kind: "conflict", field: "name" } };

/** The saved filters of a stored row; a row whose text is not a list reads as having none. */
function savedFiltersOf(row: StoredRecord): SavedFilter[] {
  try {
    const parsed: unknown = JSON.parse(String(row.filters));
    return Array.isArray(parsed) ? (parsed as SavedFilter[]) : [];
  } catch {
    return [];
  }
}

const viewOf = (row: StoredRecord): PersonalView => ({
  id: row.id, version: row.version, listId: String(row.listId), name: String(row.name),
  filters: savedFiltersOf(row), chartColumn: typeof row.chartColumn === "string" ? row.chartColumn : null,
});

/** The caller's own views of one list, by name. */
async function ownViews(reader: RegisterReader, listId: string): Promise<{ views: PersonalView[] } | { problem: RegisterDoorOutcome }> {
  const owner = (await reader.user()).hubUserId;
  const listed = await reader.listAll("personal-view", { where: { listId, responsiblePerson: owner }, pageSize: 100 });
  if (!listed.ok) return { problem: failed(listed.failure, "many") };
  const views = listed.value.rows.filter((row) => row.state !== "archived").map(viewOf);
  return { views: views.sort((first, second) => first.name.localeCompare(second.name)) };
}

/** One view as its owner reads it; the 404 of a missing record for anyone else, and for an archived one. */
async function ownView(reader: RegisterReader, id: string): Promise<{ view: PersonalView } | { problem: RegisterDoorOutcome }> {
  const read = await readOne(reader.request, "personal-view", id);
  if (read.status === "failure") return { problem: failed(read, "one") };
  return read.value.state === "archived" ? { problem: notFound } : { view: viewOf(read.value) };
}

/**
 * FR-023: a saved value that names a record is kept only while the owner may open that record. A record that cannot be
 * checked now (the store is down) fails the request: a value is never passed on unchecked.
 */
async function openableFilters(reader: RegisterReader, filters: SavedFilter[]): Promise<{ filters: SavedFilter[] } | { problem: RegisterDoorOutcome }> {
  const kept: SavedFilter[] = [];
  for (const filter of filters) {
    if (filter.recordTable !== undefined) {
      const read = await readOne(reader.request, filter.recordTable, filter.value);
      if (read.status === "failure") {
        if (read.error.category === "not_found" || read.error.category === "forbidden") continue;
        return { problem: failed(read, "one") };
      }
    }
    kept.push(filter);
  }
  return { filters: kept };
}

async function listViews(reader: RegisterReader, query: URLSearchParams): Promise<RegisterDoorOutcome> {
  const { values, refusal } = checkedQuery(query, ["listId"]);
  if (refusal) return refusal;
  if (!isListId(values.listId)) return refused("listId");
  const own = await ownViews(reader, values.listId);
  return "problem" in own ? own.problem : ok({ views: own.views });
}

async function getView(reader: RegisterReader, id: string): Promise<RegisterDoorOutcome> {
  const own = await ownView(reader, id);
  if ("problem" in own) return own.problem;
  const open = await openableFilters(reader, own.view.filters);
  if ("problem" in open) return open.problem;
  const someValuesUnavailable = open.filters.length < own.view.filters.length;
  return ok({ view: { ...own.view, filters: open.filters }, someValuesUnavailable });
}

async function createView(reader: RegisterReader, body: unknown): Promise<RegisterDoorOutcome> {
  const checked = viewCreateOf(body);
  if ("field" in checked) return refused(checked.field);
  const { listId, name, filters, chartColumn } = checked.value;
  // Read first: it also refuses a role that may not keep views (403) before anything is written.
  const own = await ownViews(reader, listId);
  if ("problem" in own) return own.problem;
  if (own.views.some((view) => view.name === name)) return nameTaken;
  if (own.views.length >= MOST_VIEWS_OF_A_LIST) return refused("listId");

  const created = await createRecord(reader.request, "personal-view", {
    listId, name, filters: JSON.stringify(filters), chartColumn,
    // Set by the hub, never by the caller (data-model section 8.1).
    scope: "hub-wide", sensitivity: "general", responsiblePerson: (await reader.user()).hubUserId,
  });
  if (created.status === "failure") return problemOfWrite(reader, created);
  const view: PersonalView = { id: created.value.id, version: created.value.version, listId, name, filters, chartColumn };
  return { kind: "ok", body: view, status: 201 };
}

async function changeView(reader: RegisterReader, id: string, version: string, body: unknown): Promise<RegisterDoorOutcome> {
  const checked = viewChangeOf(body);
  if ("field" in checked) return refused(checked.field);
  const own = await ownView(reader, id);
  if ("problem" in own) return own.problem;
  const { name, filters, chartColumn } = checked.value;
  if (name !== undefined && name !== own.view.name) {
    const others = await ownViews(reader, own.view.listId);
    if ("problem" in others) return others.problem;
    if (others.views.some((view) => view.name === name)) return nameTaken;
  }
  const changes = {
    ...(name === undefined ? {} : { name }),
    ...(filters === undefined ? {} : { filters: JSON.stringify(filters) }),
    ...(chartColumn === undefined ? {} : { chartColumn }),
  };
  const updated = await updateRecord(reader.request, "personal-view", id, version, changes);
  if (updated.status === "failure") return problemOfWrite(reader, updated);
  return ok({ ...own.view, ...checked.value, version: updated.value.version });
}

async function deleteView(reader: RegisterReader, id: string, version: string): Promise<RegisterDoorOutcome> {
  const own = await ownView(reader, id);
  if ("problem" in own) return own.problem;
  const archived = await archiveRecord(reader.request, "personal-view", id, version);
  return archived.status === "failure" ? problemOfWrite(reader, archived) : ok(undefined);
}

const CHANGE_ACTIONS = { createPersonalView: "create", updatePersonalView: "edit", deletePersonalView: "delete" } as const;

/**
 * Why the caller may not make this change now; undefined when they may. Asked of every request before `once`, because
 * `once` answers a repeat from the kept reply and decides nothing (constitution P7). A stored view must first open for
 * the caller, so another user's view stays a 404; then the role right to the change is asked. An archived view still
 * opens, so a repeat of a delete is answered.
 */
async function refusalOfChange(reader: RegisterReader, route: ChangeRoute): Promise<RegisterDoorOutcome | undefined> {
  const user = await reader.user();
  if (reader.settingsStoreFailure()) return unavailable;
  const id = "id" in route ? route.id : undefined;
  if (id !== undefined) {
    const read = await readOne(reader.request, "personal-view", id);
    if (read.status === "failure") return failed(read, "one");
  }
  const action = CHANGE_ACTIONS[route.operation];
  const storeTable = storeTableOf("personal-view");
  const decision = roleStep(user, action, kindClassOf(storeTable), storeTable);
  return decision && refusedAndLogged(reader, route.operation, action, "personal-view", decision, id);
}

/** A change: its Idempotency-Key and If-Match, then whether the caller may make it, then the change once. */
async function serveChange(services: RegisterDoorServices, reader: RegisterReader, call: PersonalViewCall, route: ChangeRoute): Promise<RegisterDoorOutcome> {
  const { body } = call;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = "id" in route ? versionOf(call) : "";
  if (version === undefined) return refused("If-Match");

  const refusal = await refusalOfChange(reader, route);
  if (refusal) return refusal;
  return once(services, { claims: call.claims, route }, key.key, () => {
    if (!("id" in route)) return createView(reader, body);
    return route.operation === "updatePersonalView" ? changeView(reader, route.id, version, body) : deleteView(reader, route.id, version);
  });
}

/** One call of a personal-view route, for a signed-in user. */
export async function servePersonalViews(services: RegisterDoorServices, call: PersonalViewCall): Promise<RegisterDoorOutcome> {
  const { route, query } = call;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  if ("id" in route && !isViewId(route.id)) return refused("id");
  if (route.operation === "listPersonalViews") return listViews(reader, query);
  if (route.operation === "getPersonalView") {
    const { refusal } = checkedQuery(query, []);
    return refusal ?? getView(reader, route.id);
  }
  return serveChange(services, reader, call, route);
}
