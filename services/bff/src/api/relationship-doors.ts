// F-025 T037, T051, T067, T075, T081 (FR-006 to FR-019, FR-023; contracts/relationship-bff.openapi.yaml): the
// relationship routes and the read doors. Every read is made as the signed-in user, so the store and F-006 both decide each
// row. A stakeholder the user may not open is the same 404 as one that does not exist. A caller without the column profile
// gets `assessmentAccess: false` and nothing derived from an assessment (FR-007).
import { holdsAssessmentProfile } from "../relationships/assessment-rules";
import { assessmentsViewOf, stakeholderPageFields } from "../relationships/assessment-view";
import { cellPeopleOf, heatPeopleOf, heatRowsView, attentionOf, mapView, priorityRowsOf, rankedStakeholders, refOf, type PriorityFilters } from "../relationships/relationship-views";
import { HEAT_COLUMNS, type HeatColumn } from "../relationships/heat-map";
import { relationshipSettingRows } from "../relationships/relationship-reads";
import { ASSESSED_STATUSES, readRelationshipSettings, type AssessedStatus } from "../relationships/relationship-settings";
import { issueCursor, readCursor } from "./record-cursor";
import {
  checkedQuery, notFound, ok, problemOfRead, readerOf, refused, unavailable, UUID,
  type RelationshipDoorCall, type RelationshipDoorOutcome, type RelationshipDoorServices, type RelationshipOperation, type RelationshipRoute,
} from "./relationship-door-call";
import type { RegisterReader } from "../register/register-reads";
import { asOpinionRead, ASSESSMENT_OPINION_FIELDS, PLACING_FIELDS, STATUS_ONLY_FIELDS, summaryFor } from "../relationships/opinion-read-log";

export { getRelationshipSettingsDoor } from "./relationship-settings-doors";
export type { RelationshipDoorOutcome, RelationshipDoorServices, RelationshipRoute } from "./relationship-door-call";

const BASE = "/api/v1/relationships";
const SEGMENT = "([^/]+)";

/** Method, path under the base and operation, in the contract's order. The fixed paths come before `{kind}`. */
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: RelationshipOperation; names: ReadonlyArray<keyof Omit<RelationshipRoute, "operation">> }> = [
  { method: "GET", pattern: /^\/priority$/, operation: "listPriority", names: [] },
  { method: "GET", pattern: /^\/priority\/map$/, operation: "getPriorityMap", names: [] },
  { method: "GET", pattern: /^\/heat-map$/, operation: "getHeatMap", names: [] },
  { method: "GET", pattern: /^\/heat-map\/cell$/, operation: "listHeatMapCell", names: [] },
  { method: "GET", pattern: /^\/needs-attention$/, operation: "listNeedsAttention", names: [] },
  { method: "GET", pattern: /^\/settings$/, operation: "getRelationshipSettings", names: [] },
  { method: "PUT", pattern: /^\/settings\/priority-weights$/, operation: "changePriorityWeights", names: [] },
  { method: "PUT", pattern: /^\/settings\/attention-statuses$/, operation: "changeAttentionStatuses", names: [] },
  { method: "PUT", pattern: /^\/settings\/stale-days$/, operation: "changeStaleDays", names: [] },
  { method: "GET", pattern: new RegExp(`^/${SEGMENT}/${SEGMENT}/assessments$`), operation: "getStakeholderAssessments", names: ["kind", "id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/${SEGMENT}/assessments$`), operation: "recordAssessment", names: ["kind", "id"] },
  { method: "PATCH", pattern: new RegExp(`^/${SEGMENT}/${SEGMENT}/assessments/${SEGMENT}$`), operation: "refuseAssessmentChange", names: ["kind", "id", "assessmentId"] },
  { method: "DELETE", pattern: new RegExp(`^/${SEGMENT}/${SEGMENT}/assessments/${SEGMENT}$`), operation: "refuseAssessmentDelete", names: ["kind", "id", "assessmentId"] },
];

/** The relationship operation a request names, or undefined for any method and path the contract does not declare. */
export function relationshipRouteOf(method: string | undefined, path: string): RelationshipRoute | undefined {
  if (method === undefined || !path.startsWith(`${BASE}/`)) return undefined;
  const rest = path.slice(BASE.length);
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(rest);
    if (!match) continue;
    const found: RelationshipRoute = { operation: route.operation };
    route.names.forEach((name, index) => { (found as unknown as Record<string, string>)[name] = match[index + 1]; });
    return found;
  }
  return undefined;
}

/** The changing operations whose contract has no request body. The two refusal doors take none. */
const WRITES_WITHOUT_BODY: readonly RelationshipOperation[] = ["refuseAssessmentChange", "refuseAssessmentDelete"];

export function relationshipOperationTakesBody(operation: RelationshipOperation): boolean {
  if (WRITES_WITHOUT_BODY.includes(operation)) return false;
  return ROUTES.find((route) => route.operation === operation)?.method !== "GET";
}

const now = (services: RelationshipDoorServices): Date => services.now?.() ?? new Date();
const KINDS = { people: "person", organisations: "organisation" } as const;

/** GET /api/v1/relationships/{kind}/{id}/assessments */
export async function getStakeholderAssessmentsDoor(services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> {
  const { kind, id = "" } = call.route;
  if (kind !== "people" && kind !== "organisations") return refused("kind");
  if (!UUID.test(id)) return refused("id");
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  return asOpinionRead(reader, "getStakeholderAssessments", async () => {
    const row = await reader.readOne(KINDS[kind], id, stakeholderPageFields(KINDS[kind]));
    if (!row.ok) return problemOfRead(reader, row.failure, "one");
    if (row.value === undefined) return notFound;
    const view = await assessmentsViewOf(reader, KINDS[kind], row.value, now(services));
    return view.ok ? ok(view.value) : problemOfRead(reader, view.failure, "one");
  }, (body) => summaryFor(ASSESSMENT_OPINION_FIELDS, lengthOf(body.history)));
}

/**
 * A store that failed to give the user's settings leaves the caller with no role, which must not read as "no assessment profile":
 * a derived door then answers the store's failure (503 or 429), never an empty 200 (FR-022). Undefined when the settings were read.
 */
async function storeFailureOf(reader: RegisterReader): Promise<RelationshipDoorOutcome | undefined> {
  await reader.user();
  const failure = reader.settingsStoreFailure();
  return failure === undefined ? undefined : problemOfRead(reader, failure, "many");
}

/** The length of a list in a reply body, 0 for anything else. */
const lengthOf = (value: unknown): number => (Array.isArray(value) ? value.length : 0);

/** The paged slice of an ordered list: the page, the whole count and the cursor of the next page (an offset, signed). */
function pageOf<Item>(services: RelationshipDoorServices, values: Record<string, string>, door: string, bound: Record<string, unknown>, items: readonly Item[], defaultSize: number):
  { slice: Item[]; pageSize: number; nextCursor?: string } | { refusal: RelationshipDoorOutcome } {
  const pageSize = values.pageSize === undefined ? defaultSize : Number(values.pageSize);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) return { refusal: refused("pageSize") };
  const key = services.cursorKey;
  if (!key) return { refusal: unavailable };
  const checked = { door, ...bound, pageSize };
  let offset = 0;
  if (values.cursor !== undefined) {
    const text = readCursor(key, values.cursor, checked);
    if (text === undefined || !/^\d{1,4}$/.test(text)) return { refusal: refused("cursor") };
    offset = Number(text);
  }
  const next = offset + pageSize;
  return { slice: items.slice(offset, next), pageSize, ...(next < items.length ? { nextCursor: issueCursor(key, String(next), checked) } : {}) };
}

/** A whole number 1 to 5 as text, or undefined; `refused` when it is something else. */
function scoreOf(value: string | undefined): number | undefined | "refused" {
  if (value === undefined) return undefined;
  return /^[1-5]$/.test(value) ? Number(value) : "refused";
}

const FILTERS = ["owner", "role", "organisation", "relationshipStatus"];

/** The filters of the priority list and map, checked. The first that is not what the contract allows names itself. */
function priorityFiltersOf(values: Record<string, string>, withPlace: boolean): { filters: PriorityFilters } | { refusal: RelationshipDoorOutcome } {
  for (const name of ["owner", "role", "organisation"]) if (values[name] !== undefined && !UUID.test(values[name])) return { refusal: refused(name) };
  if (values.relationshipStatus !== undefined && !(ASSESSED_STATUSES as readonly string[]).includes(values.relationshipStatus)) return { refusal: refused("relationshipStatus") };
  const filters: PriorityFilters = {
    owner: values.owner, role: values.role, organisation: values.organisation, relationshipStatus: values.relationshipStatus as AssessedStatus | undefined,
  };
  if (withPlace) {
    const power = scoreOf(values.power);
    const interest = scoreOf(values.interest);
    if (power === "refused") return { refusal: refused("power") };
    if (interest === "refused") return { refusal: refused("interest") };
    if (power !== undefined && interest === undefined) return { refusal: refused("interest") };
    if (interest !== undefined && power === undefined) return { refusal: refused("power") };
    filters.power = power;
    filters.interest = interest;
  }
  return { filters };
}

/** The settings the priority views need, or null when the weights are missing or unreadable (fail closed). */
async function weightsOf(reader: RegisterReader) {
  const rows = await relationshipSettingRows(reader);
  if (!rows.ok) return rows;
  return { ok: true as const, value: readRelationshipSettings(rows.value) };
}

/** GET /api/v1/relationships/priority */
export async function listPriorityDoor(services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, [...FILTERS, "power", "interest", "pageSize", "cursor"]);
  if (refusal) return refusal;
  const asked = priorityFiltersOf(values, true);
  if ("refusal" in asked) return asked.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  return asOpinionRead(reader, "listPriority", async () => {
    const down = await storeFailureOf(reader);
    if (down) return down;
    const defaultSize = await reader.defaultPageSize();
    if (!holdsAssessmentProfile(await reader.user())) return ok({ assessmentAccess: false, settingsReady: true, rows: [], pageSize: defaultSize });
    const settings = await weightsOf(reader);
    if (!settings.ok) return problemOfRead(reader, settings.failure, "many");
    const weights = settings.value.priorityWeights;
    if (weights === null) return ok({ assessmentAccess: true, settingsReady: false, rows: [], pageSize: defaultSize });
    const ranked = await rankedStakeholders(reader, asked.filters, weights, now(services));
    if (!ranked.ok) return problemOfRead(reader, ranked.failure, "many");
    const paged = pageOf(services, values, "relationship-priority", { ...asked.filters }, ranked.value.ranked, defaultSize);
    if ("refusal" in paged) return paged.refusal;
    const rows = await priorityRowsOf(reader, paged.slice, ranked.value.set, now(services));
    if (!rows.ok) return problemOfRead(reader, rows.failure, "many");
    return ok({
      assessmentAccess: true, settingsReady: true, rows: rows.value, pageSize: paged.pageSize,
      total: ranked.value.ranked.length, complete: ranked.value.complete, ...(paged.nextCursor === undefined ? {} : { nextCursor: paged.nextCursor }),
    });
  }, (body) => summaryFor(PLACING_FIELDS, lengthOf(body.rows)));
}

/** GET /api/v1/relationships/priority/map */
export async function getPriorityMapDoor(services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, FILTERS);
  if (refusal) return refusal;
  const asked = priorityFiltersOf(values, false);
  if ("refusal" in asked) return asked.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  return asOpinionRead(reader, "getPriorityMap", async () => {
    const down = await storeFailureOf(reader);
    if (down) return down;
    if (!holdsAssessmentProfile(await reader.user())) return ok({ assessmentAccess: false, settingsReady: true, points: [] });
    const settings = await weightsOf(reader);
    if (!settings.ok) return problemOfRead(reader, settings.failure, "many");
    const weights = settings.value.priorityWeights;
    if (weights === null) return ok({ assessmentAccess: true, settingsReady: false, points: [] });
    const ranked = await rankedStakeholders(reader, asked.filters, weights, now(services));
    if (!ranked.ok) return problemOfRead(reader, ranked.failure, "many");
    return ok({ assessmentAccess: true, settingsReady: true, points: mapView(ranked.value.ranked), total: ranked.value.ranked.length, complete: ranked.value.complete });
  }, (body) => summaryFor(PLACING_FIELDS, typeof body.total === "number" ? body.total : 0));
}

/** The owner and role filters the heat map takes, checked. */
function heatFiltersOf(values: Record<string, string>): { filters: { owner?: string; role?: string } } | { refusal: RelationshipDoorOutcome } {
  for (const name of ["owner", "role"]) if (values[name] !== undefined && !UUID.test(values[name])) return { refusal: refused(name) };
  return { filters: { owner: values.owner, role: values.role } };
}

/** GET /api/v1/relationships/heat-map */
export async function getHeatMapDoor(services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, ["owner", "role"]);
  if (refusal) return refusal;
  const asked = heatFiltersOf(values);
  if ("refusal" in asked) return asked.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  return asOpinionRead(reader, "getHeatMap", async () => {
    const down = await storeFailureOf(reader);
    if (down) return down;
    if (!holdsAssessmentProfile(await reader.user())) return ok({ assessmentAccess: false, rows: [] });
    const heat = await heatPeopleOf(reader, asked.filters, now(services));
    if (!heat.ok) return problemOfRead(reader, heat.failure, "many");
    return ok({ assessmentAccess: true, rows: heatRowsView(heat.value.organisations, heat.value.people), complete: heat.value.complete });
  }, (body) => summaryFor(STATUS_ONLY_FIELDS, peopleWithStatusIn(body.rows)));
}

/** The people the heat map's rows count in a column that shows a status (the not-assessed column shows none). */
function peopleWithStatusIn(rows: unknown): number {
  if (!Array.isArray(rows)) return 0;
  const cells = (rows as Array<{ cells: Array<{ column: string; count: number }> }>).flatMap((row) => row.cells);
  return cells.filter((cell) => cell.column !== "not-assessed").reduce((sum, cell) => sum + cell.count, 0);
}

/** GET /api/v1/relationships/heat-map/cell */
export async function listHeatMapCellDoor(services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, ["organisation", "column", "owner", "role", "pageSize", "cursor"]);
  if (refusal) return refusal;
  if (values.organisation === undefined || !UUID.test(values.organisation)) return refused("organisation");
  const column = values.column;
  if (column === undefined || !(HEAT_COLUMNS as readonly string[]).includes(column)) return refused("column");
  const asked = heatFiltersOf(values);
  if ("refusal" in asked) return asked.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  return asOpinionRead(reader, "listHeatMapCell", async () => {
    const down = await storeFailureOf(reader);
    if (down) return down;
    const defaultSize = await reader.defaultPageSize();
    if (!holdsAssessmentProfile(await reader.user())) return ok({ assessmentAccess: false, people: [], pageSize: defaultSize });
    const heat = await heatPeopleOf(reader, asked.filters, now(services));
    if (!heat.ok) return problemOfRead(reader, heat.failure, "many");
    const people = cellPeopleOf(
      { organisations: heat.value.organisations, people: heat.value.people },
      heat.value.personRows, values.organisation, column as HeatColumn,
    );
    const paged = pageOf(services, values, "relationship-heat-cell", { organisation: values.organisation, column, ...asked.filters }, people, defaultSize);
    if ("refusal" in paged) return paged.refusal;
    return ok({
      assessmentAccess: true, people: paged.slice, pageSize: paged.pageSize, total: people.length, complete: heat.value.complete,
      ...(paged.nextCursor === undefined ? {} : { nextCursor: paged.nextCursor }),
    });
  }, (body) => summaryFor(STATUS_ONLY_FIELDS, column === "not-assessed" || typeof body.total !== "number" ? 0 : body.total));
}

/** GET /api/v1/relationships/needs-attention */
export async function listNeedsAttentionDoor(services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, ["pageSize", "cursor"]);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  return asOpinionRead(reader, "listNeedsAttention", async () => {
    const down = await storeFailureOf(reader);
    if (down) return down;
    const defaultSize = await reader.defaultPageSize();
    const user = await reader.user();
    const holder = holdsAssessmentProfile(user);
    const settings = await weightsOf(reader);
    if (!settings.ok) return problemOfRead(reader, settings.failure, "many");
    const { staleDays, attentionStatuses } = settings.value;
    // Fail closed: nothing is flagged without the stale days, and a holder's status reason needs its setting too.
    if (staleDays === null || (holder && attentionStatuses === null)) return ok({ settingsReady: false, items: [], pageSize: defaultSize });
    const found = await attentionOf(reader, holder, { statuses: attentionStatuses ?? [], staleDays }, user.hubUserId, now(services));
    if (!found.ok) return problemOfRead(reader, found.failure, "many");
    const paged = pageOf(services, values, "relationship-attention", {}, found.value.items, defaultSize);
    if ("refusal" in paged) return paged.refusal;
    return ok({
      settingsReady: true,
      items: paged.slice.map((item) => ({ stakeholder: refOf(found.value.rows.get(item.id)!), owned: item.owned, reasons: item.reasons })),
      pageSize: paged.pageSize, total: found.value.items.length, complete: found.value.complete,
      ...(paged.nextCursor === undefined ? {} : { nextCursor: paged.nextCursor }),
    });
  }, (body) => summaryFor(STATUS_ONLY_FIELDS, itemsWithStatusReason(body.items)));
}

/** The items of a needs-attention page that have a `status` reason: the only ones whose reply came from an opinion field. */
function itemsWithStatusReason(items: unknown): number {
  if (!Array.isArray(items)) return 0;
  return (items as Array<{ reasons: Array<{ kind: string }> }>).filter((item) => item.reasons.some((reason) => reason.kind === "status")).length;
}
