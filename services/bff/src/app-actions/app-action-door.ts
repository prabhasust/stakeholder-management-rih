// F-039 (FR-004, FR-005, FR-006, FR-013, FR-014; ADR-F039-03): `GET /api/v1/app-actions/{actionId}`, the hub's door for a
// Power App (CON-20). It is not a second way to read. Each of the four actions runs the web app's own register read, in this
// process, as the signed-in user, so the web app's role, scope, sensitivity and masking decide first. The reply is then
// narrowed by CON-20's filter (PAR-01 to PAR-06). Nothing is kept: every call reads the settings and the catalogue again.
import { kindClassOf } from "../../../../packages/access-model";
import { isRingFenced } from "../../../../packages/access-model/logged-read";
import { refuse } from "../access/access-logging-steps";
import { roleStep } from "../access/access-request";
import { storeTableOf } from "../access/record-facts";
import { loadTableSchema, mergedProperties } from "../../../../packages/canonical-model/schemas";
import type { TableName } from "../../../../packages/canonical-model/types";
import { offeredActionOf, type AppRecord, type AppReplyResult, type PowerAppsDoor } from "../../../../connectors/power-apps";
import type { AppAction } from "../../../../connectors/power-apps/offered-actions";
import type { VerifiedClaims } from "../auth/token-verifier";
import { serveRegisterDoor, type RegisterDoorServices } from "../api/register-doors";
import type { ProblemKind } from "../api/problem";
import type { LogReason } from "../logging/auth-log";
import { createRegisterReader } from "../register/register-reads";

/** What the backend is given for this door. */
export interface AppActionServices {
  door: PowerAppsDoor;
}

export interface AppActionCall {
  claims: VerifiedClaims;
  requestId: string;
  /** The `{actionId}` of the path, as sent. */
  actionId: string;
  query: URLSearchParams;
}

export type AppActionOutcome =
  /** The filtered reply (contract AppActionReply). */
  | { kind: "reply"; body: unknown }
  /** A refusal this door decided: the BFF logs it and sends the problem. */
  | { kind: "refused"; problem: ProblemKind; reason: LogReason; field?: string }
  /** The web app's own read answered with a problem: it is passed on as it is, so the Power App gets the web app's body. */
  | { kind: "problem"; problem: { kind: ProblemKind; retryAfterSeconds?: number; field?: string } };

type Reader = NonNullable<ReturnType<typeof createRegisterReader>>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CURSOR = /^[A-Za-z0-9_-]{1,2048}$/;
/** The contract's longest `nextCursor`. A longer cursor cannot be sent, so the page is the last one this door gives. */
const MAXIMUM_NEXT_CURSOR = 200;
const MAXIMUM_PAGE_SIZE = 50;
/** Every scope a record can have, for the "everything is ring-fenced" answer when the setting cannot be read. */
const EVERY_SCOPE = ["network", "retail-facing", "network-and-retail-facing", "hub-wide"] as const;

/**
 * Each canonical field's data class, from the canonical model's schemas (x-data-class), for the two tables an action reads.
 * A name both tables have with different classes is `restricted`, so it is never passed on (fail closed).
 */
export function canonicalFieldClasses(): Record<string, string> {
  const classes: Record<string, string> = {};
  for (const table of ["person", "organisation"] as const satisfies TableName[]) {
    for (const [name, property] of Object.entries(mergedProperties(loadTableSchema(table)))) {
      const known = classes[name];
      classes[name] = known === undefined || known === property["x-data-class"] ? property["x-data-class"] : "restricted";
    }
  }
  return classes;
}

/** The query each action accepts (contract callAppAction). `kind` is also sent with the one-record reads; they ignore it. */
const ALLOWED_QUERY: Record<AppAction["id"], readonly string[]> = {
  "list-stakeholders": ["kind", "pageSize", "cursor"],
  "read-person": ["id", "kind"],
  "read-organisation": ["id", "kind"],
  "list-organisation-people": ["id", "pageSize", "cursor"],
};

/** The query this action accepts, checked, and the one the register's read gets. Anything else is refused by name. */
function checkedQuery(action: AppAction, query: URLSearchParams): { register: URLSearchParams; id?: string } | { field: string } {
  const register = new URLSearchParams();
  for (const name of new Set(query.keys())) {
    if (!ALLOWED_QUERY[action.id].includes(name) || query.getAll(name).length > 1) return { field: name.slice(0, 60) };
  }
  const id = query.get("id") ?? undefined;
  if (action.takesId && (id === undefined || !UUID.test(id))) return { field: "id" };
  const kind = query.get("kind");
  if (kind !== null) {
    if (kind !== "person" && kind !== "organisation") return { field: "kind" };
    if (action.id === "list-stakeholders") register.set("kind", kind);
  }
  const pageSize = query.get("pageSize");
  if (pageSize !== null) {
    if (!/^\d{1,3}$/.test(pageSize) || Number(pageSize) < 1 || Number(pageSize) > MAXIMUM_PAGE_SIZE) return { field: "pageSize" };
    register.set("pageSize", pageSize);
  }
  const cursor = query.get("cursor");
  if (cursor !== null) {
    if (!CURSOR.test(cursor)) return { field: "cursor" };
    register.set("cursor", cursor);
  }
  return { register, id };
}

interface Card { id: string; kind: "person" | "organisation"; displayName?: string | null; positionTitle?: string | null; personType?: string; personStatus?: string; hubUser?: string; unverified?: boolean; maskedFields?: string[] }
interface RecordView { id: string; displayName?: string | null; unverified?: boolean; details?: Record<string, unknown>; maskedFields?: string[] }

/** A register card or page as canonical field names and values: the names the model uses, not the view's. */
function canonicalFieldsOf(kind: "person" | "organisation", view: Card | RecordView): Record<string, unknown> {
  const fields: Record<string, unknown> = { [kind === "person" ? "fullName" : "name"]: view.displayName ?? null };
  if (view.unverified !== undefined) fields.verified = !view.unverified;
  const card = view as Card;
  for (const name of ["positionTitle", "personType", "personStatus", "hubUser"] as const) if (card[name] !== undefined) fields[name] = card[name];
  Object.assign(fields, (view as RecordView).details ?? {});
  // A null is a field the user may not see or that is empty. A nested value (a reference with its own parts) is not one
  // canonical field, so it is not passed on either: only text, numbers and booleans are.
  for (const name of Object.keys(fields)) {
    const value = fields[name];
    if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") delete fields[name];
  }
  return fields;
}

interface Found { table: "person" | "organisation"; id: string; fields: Record<string, unknown>; maskedFields: string[]; sensitivity: string }

/** The records of a register reply: a page of cards, or one record. Anything else holds no record. */
function foundIn(action: AppAction, body: unknown): Found[] {
  const reply = body as { cards?: Card[] } & RecordView;
  if (action.registerOperation === "getPersonRecord" || action.registerOperation === "getOrganisationRecord") {
    const table = action.registerOperation === "getPersonRecord" ? "person" : "organisation";
    return [{ table, id: reply.id, fields: canonicalFieldsOf(table, reply), maskedFields: reply.maskedFields ?? [], sensitivity: String((reply as { sensitivity?: string }).sensitivity ?? "") }];
  }
  return (reply.cards ?? []).map((card) => ({
    table: card.kind, id: card.id, fields: canonicalFieldsOf(card.kind, card), maskedFields: card.maskedFields ?? [],
    sensitivity: String((card as { sensitivity?: string }).sensitivity ?? ""),
  }));
}

/**
 * The reply carries a record's sensitivity but not its scope, so the scope is read once more, as the same user: a record the
 * user may not open is not returned by that read and so is not passed on. The ring-fenced scopes come from the same settings
 * read, now. A setting that cannot be read makes every scope ring-fenced (fail closed).
 */
async function recordsWithScope(reader: Reader, found: Found[]): Promise<{ records: AppRecord[]; ringFenced: string[] } | undefined> {
  const scopeOf = new Map<string, string>();
  for (const table of ["person", "organisation"] as const) {
    const ids = found.filter((one) => one.table === table).map((one) => one.id);
    if (ids.length === 0) continue;
    const read = await reader.listIn(table, "id", ids, { fields: ["scope"] });
    if (!read.ok) return undefined;
    for (const row of read.value) if (typeof row.scope === "string") scopeOf.set(row.id, row.scope);
  }
  const ringFenced = await ringFencedScopesOf(reader);
  const records = found.filter((one) => scopeOf.has(one.id)).map((one) => ({
    scope: scopeOf.get(one.id)!, sensitivity: one.sensitivity, fields: one.fields, maskedFields: one.maskedFields,
  }));
  return { records, ringFenced };
}

async function ringFencedScopesOf(reader: Reader): Promise<string[]> {
  try {
    const text = await reader.settingText("access.ringFencedScopes");
    const parsed: unknown = text === undefined ? undefined : JSON.parse(text);
    if (!Array.isArray(parsed) || !parsed.every((scope) => scope === "network" || scope === "retail-facing")) return [...EVERY_SCOPE];
    return EVERY_SCOPE.filter((scope) => isRingFenced(scope, parsed));
  } catch {
    return [...EVERY_SCOPE];
  }
}


export async function serveAppAction(services: AppActionServices, registerServices: RegisterDoorServices, call: AppActionCall): Promise<AppActionOutcome> {
  // The closed list first: an action that is not offered is refused whatever else is wrong with the call.
  const action = offeredActionOf(call.actionId);
  if (action === undefined) return { kind: "refused", problem: "not_allowed", reason: "action_not_offered" };
  if (!services.door.enabled) return { kind: "refused", problem: "unavailable", reason: "connector_disabled" };
  const checked = checkedQuery(action, call.query);
  if ("field" in checked) return { kind: "refused", problem: "bad_request", reason: "bad_request", field: checked.field };

  const reader = createRegisterReader(registerServices, call.claims, call.requestId, registerServices.access.registerStore);
  if (reader === undefined) return { kind: "problem", problem: { kind: "unavailable" } };
  // The web app answers a read of one record from a user whose role grants no view right with the one body it gives a record
  // that is missing or hidden (404). A Power App is told the plain fact instead, 403 not_allowed, which says nothing about
  // any record (FR-005, IT-116). The refusal is logged and sent as access.denied as every refusal is.
  if (action.takesId) {
    const table = action.id === "read-person" ? "person" : "organisation";
    const early = roleStep(await reader.user(), "view", kindClassOf(storeTableOf(table)));
    if (early !== undefined) {
      const refusal = await refuse(reader.request, action.registerOperation, "view", storeTableOf(table), early);
      return { kind: "problem", problem: { kind: refusal.error.category === "log_unavailable" ? "log_unavailable" : "not_allowed" } };
    }
  }

  const served = await serveRegisterDoor(registerServices, {
    claims: call.claims, requestId: call.requestId, route: { operation: action.registerOperation, ...(checked.id === undefined ? {} : { id: checked.id }) }, query: checked.register,
  });
  if (served.kind === "not_built") return { kind: "refused", problem: "unavailable", reason: "target_failed" };
  if (served.kind === "problem") return { kind: "problem", problem: served.problem };

  const found = foundIn(action, served.body);
  const withScope = await recordsWithScope(reader, found);
  if (withScope === undefined) return { kind: "problem", problem: { kind: "unavailable" } };
  const result: AppReplyResult = services.door.filter({ records: withScope.records, fieldClasses: canonicalFieldClasses(), ringFencedScopes: withScope.ringFenced });
  const cursor = (served.body as { nextCursor?: string }).nextCursor;
  // Nothing is said about what was held back: with no data passed on, there is no next page either.
  const nextCursor = result.heldBack === null && cursor !== undefined && cursor.length <= MAXIMUM_NEXT_CURSOR ? cursor : null;
  return { kind: "reply", body: { action: action.id, items: result.items, nextCursor, heldBack: result.heldBack } };
}
