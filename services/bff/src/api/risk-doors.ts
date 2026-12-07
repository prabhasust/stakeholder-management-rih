// F-023 T032 (FR-008, FR-023, FR-025; contracts/risk-bff.openapi.yaml): the risk register's routes and read doors.
// Every read is made as the signed-in user, so the store and F-006 both decide each row; a risk the user may not open
// is the same 404 as one that does not exist.
import { matchingRisks, matrixCellsOf } from "../risks/risk-lists";
import { riskViewOf, RISK_FIELDS } from "../risks/risk-page";
import { matrixSettingOf, riskCategoriesOf, rolesOf } from "../risks/risk-reference";
import {
  checkedQuery, notFound, ok, problemOfRead, readerOf, refused, unavailable, UUID,
  type RiskDoorCall, type RiskDoorOutcome, type RiskDoorServices, type RiskOperation, type RiskRoute,
} from "./risk-door-call";
import { FILTER_PARAMETERS, riskFiltersOf, riskPageReply } from "./risk-list-query";

export type { RiskDoorOutcome, RiskDoorServices, RiskRoute } from "./risk-door-call";

const BASE = "/api/v1/risks";
const SEGMENT = "([^/]+)";

/** Method, path under the base and operation, in the contract's order. The fixed paths come before `{id}`. */
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: RiskOperation; names: ReadonlyArray<keyof Omit<RiskRoute, "operation">> }> = [
  { method: "GET", pattern: /^$/, operation: "listRisks", names: [] },
  { method: "POST", pattern: /^$/, operation: "createRisk", names: [] },
  { method: "GET", pattern: /^\/matrix$/, operation: "getRiskMatrix", names: [] },
  { method: "GET", pattern: /^\/escalated$/, operation: "listEscalatedRisks", names: [] },
  { method: "GET", pattern: /^\/settings$/, operation: "getRiskSettings", names: [] },
  { method: "GET", pattern: new RegExp(`^/settings/escalation-contacts/${SEGMENT}$`), operation: "getEscalationContacts", names: ["level"] },
  { method: "PUT", pattern: new RegExp(`^/settings/escalation-contacts/${SEGMENT}$`), operation: "changeEscalationContacts", names: ["level"] },
  { method: "PUT", pattern: /^\/settings\/matrix$/, operation: "changeRiskMatrix", names: [] },
  { method: "GET", pattern: new RegExp(`^/${SEGMENT}$`), operation: "getRisk", names: ["id"] },
  { method: "PATCH", pattern: new RegExp(`^/${SEGMENT}$`), operation: "updateRisk", names: ["id"] },
  { method: "PUT", pattern: new RegExp(`^/${SEGMENT}/owner$`), operation: "changeRiskOwner", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/close$`), operation: "closeRisk", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/archive$`), operation: "archiveRisk", names: ["id"] },
  { method: "PUT", pattern: new RegExp(`^/${SEGMENT}/escalation$`), operation: "escalateRisk", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/escalation/clear$`), operation: "clearRiskEscalation", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/people$`), operation: "addRiskPersonLink", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/people/${SEGMENT}/end$`), operation: "endRiskPersonLink", names: ["id", "linkId"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/related$`), operation: "addRiskRelation", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/related/${SEGMENT}/end$`), operation: "endRiskRelation", names: ["id", "relationId"] },
];

/** The risk operation a request names, or undefined for any method and path the contract does not declare. */
export function riskRouteOf(method: string | undefined, path: string): RiskRoute | undefined {
  if (method === undefined || (path !== BASE && !path.startsWith(`${BASE}/`))) return undefined;
  const rest = path.slice(BASE.length);
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(rest);
    if (!match) continue;
    const found: RiskRoute = { operation: route.operation };
    route.names.forEach((name, index) => { (found as unknown as Record<string, string>)[name] = match[index + 1]; });
    return found;
  }
  return undefined;
}

/** The changing operations whose contract has no request body: the path names all they need. */
const WRITES_WITHOUT_BODY: readonly RiskOperation[] = ["closeRisk", "archiveRisk", "endRiskPersonLink", "endRiskRelation"];

export function riskOperationTakesBody(operation: RiskOperation): boolean {
  if (WRITES_WITHOUT_BODY.includes(operation)) return false;
  return ROUTES.find((route) => route.operation === operation)?.method !== "GET";
}

/** GET /api/v1/risks/{id}: the risk page. A restricted risk's read is logged by F-006, and fails closed. */
export async function getRiskDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const id = call.route.id ?? "";
  if (!UUID.test(id)) return refused("id");
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const row = await reader.readOne("risk", id, RISK_FIELDS);
  if (!row.ok) return problemOfRead(reader, row.failure, "one");
  if (row.value === undefined) return notFound;
  const view = await riskViewOf(reader, row.value);
  return view.ok ? ok(view.value) : problemOfRead(reader, view.failure, "one");
}

/** GET /api/v1/risks: one page of the register, filtered and in its order. */
export async function listRisksDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, [...FILTER_PARAMETERS, "likelihood", "consequence", "pageSize", "cursor"]);
  if (refusal) return refusal;
  const asked = riskFiltersOf(values);
  if ("refusal" in asked) return asked.refusal;
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const setting = await matrixSettingOf(reader);
  if (!setting.ok) return problemOfRead(reader, setting.failure, "many");
  const matched = await matchingRisks(reader, asked.filters, setting.value.matrix);
  if (!matched.ok) return problemOfRead(reader, matched.failure, "many");
  const request = { cursorKey: services.cursorKey, values, bound: { door: "risks", ...asked.filters }, matrix: setting.value.matrix };
  return riskPageReply(reader, request, matched.value);
}

/** GET /api/v1/risks/matrix: how many matching risks sit in each of the 25 cells, and each cell's band. */
export async function getRiskMatrixDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, FILTER_PARAMETERS);
  if (refusal) return refusal;
  const asked = riskFiltersOf(values);
  if ("refusal" in asked) return asked.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const setting = await matrixSettingOf(reader);
  if (!setting.ok) return problemOfRead(reader, setting.failure, "many");
  const matched = await matchingRisks(reader, asked.filters, setting.value.matrix);
  if (!matched.ok) return problemOfRead(reader, matched.failure, "many");
  const { rows, complete } = matched.value;
  return ok({ cells: matrixCellsOf(rows, setting.value.matrix), total: rows.length, complete });
}

/** GET /api/v1/risks/settings: the matrix, categories, roles and levels the screens need. */
export async function getRiskSettingsDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const setting = await matrixSettingOf(reader);
  if (!setting.ok) return problemOfRead(reader, setting.failure, "many");
  const categories = await riskCategoriesOf(reader);
  if (!categories.ok) return problemOfRead(reader, categories.failure, "many");
  const roles = await rolesOf(reader);
  if (!roles.ok) return problemOfRead(reader, roles.failure, "many");
  return ok({
    matrix: setting.value.matrix, matrixVersion: setting.value.version,
    categories: categories.value, roles: roles.value, levels: ["elt", "board"],
  });
}
