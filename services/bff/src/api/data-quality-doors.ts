// F-031 T021 (FR-010, FR-021; NFR-SEC-02; contracts/data-quality-bff.openapi.yaml): the data quality and digest routes, and which
// function serves each operation. The routes live under /api/v1/data-quality, /api/v1/digest and /api/v1/me/digest-choice. A
// method and path the contract does not declare is not routed at all (the server answers it as it answers any unknown route),
// so there is no second way in. The doors themselves are built by the tasks that name them; an operation with no door yet
// answers 501, and the door inventory test lists exactly those.
// Two checks are made here, once, for every operation, before any door runs: a query parameter the contract does not declare
// (or one sent twice) is 400, and so is a body property it does not declare. Both name the thing at fault, never its value.
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { checkedQuery } from "./risk-door-call";

export type DataQualityOperation =
  | "getDataQualitySummary" | "listDataQualityItems" | "getRecordDataQuality" | "recertifyRecord" | "assignSteward"
  | "listStewardCandidates" | "getWeeklyDigest" | "getDigestChoice" | "changeDigestChoice";

export interface DataQualityRoute {
  operation: DataQualityOperation;
  /** The path values, as sent; each door checks its own against the contract's limits. */
  list?: string;
  recordType?: string;
  id?: string;
}

export type DataQualityDoorServices = RegisterDoorServices;
export type DataQualityDoorOutcome = RegisterDoorOutcome;
export type DataQualityDoorCall = Omit<RegisterDoorCall, "route"> & { route: DataQualityRoute };
export type DataQualityDoor = (services: DataQualityDoorServices, call: DataQualityDoorCall) => Promise<DataQualityDoorOutcome>;

/** The nine operations of the contract, in its order. */
export const DATA_QUALITY_OPERATIONS: readonly DataQualityOperation[] = [
  "getDataQualitySummary", "listDataQualityItems", "getRecordDataQuality", "recertifyRecord", "assignSteward",
  "listStewardCandidates", "getWeeklyDigest", "getDigestChoice", "changeDigestChoice",
];

const SEGMENT = "([^/]+)";
const RECORD = `^/api/v1/data-quality/records/${SEGMENT}/${SEGMENT}`;

/** Method, path and operation, in the contract's order. */
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: DataQualityOperation; names: ReadonlyArray<"list" | "recordType" | "id"> }> = [
  { method: "GET", pattern: /^\/api\/v1\/data-quality$/, operation: "getDataQualitySummary", names: [] },
  { method: "GET", pattern: new RegExp(`^/api/v1/data-quality/lists/${SEGMENT}$`), operation: "listDataQualityItems", names: ["list"] },
  { method: "GET", pattern: new RegExp(`${RECORD}$`), operation: "getRecordDataQuality", names: ["recordType", "id"] },
  { method: "POST", pattern: new RegExp(`${RECORD}/recertify$`), operation: "recertifyRecord", names: ["recordType", "id"] },
  { method: "PUT", pattern: new RegExp(`${RECORD}/steward$`), operation: "assignSteward", names: ["recordType", "id"] },
  { method: "GET", pattern: new RegExp(`${RECORD}/steward-candidates$`), operation: "listStewardCandidates", names: ["recordType", "id"] },
  { method: "GET", pattern: /^\/api\/v1\/digest$/, operation: "getWeeklyDigest", names: [] },
  { method: "GET", pattern: /^\/api\/v1\/me\/digest-choice$/, operation: "getDigestChoice", names: [] },
  { method: "PUT", pattern: /^\/api\/v1\/me\/digest-choice$/, operation: "changeDigestChoice", names: [] },
];

/** The operation a request names, or undefined for any method and path the contract does not declare. */
export function dataQualityRouteOf(method: string | undefined, path: string): DataQualityRoute | undefined {
  if (method === undefined) return undefined;
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(path);
    if (!match) continue;
    const found: DataQualityRoute = { operation: route.operation };
    route.names.forEach((name, index) => { found[name] = match[index + 1]; });
    return found;
  }
  return undefined;
}

/** The query parameters each operation declares. An operation not listed takes none. */
const QUERY_PARAMETERS: Partial<Record<DataQualityOperation, readonly string[]>> = {
  getDataQualitySummary: ["view"],
  listDataQualityItems: ["view", "pageSize", "cursor"],
};

/** The body properties each write declares. An operation not listed takes no body. */
const BODY_PROPERTIES: Partial<Record<DataQualityOperation, readonly string[]>> = {
  assignSteward: ["steward"],
  changeDigestChoice: ["channel", "day"],
};

export const dataQualityOperationTakesBody = (operation: DataQualityOperation): boolean => BODY_PROPERTIES[operation] !== undefined;
export const dataQualityOperationTakesQuery = (operation: DataQualityOperation): boolean => QUERY_PARAMETERS[operation] !== undefined;

/** Both writes carry a uuid or two short words, so 2,000 characters is far more than any honest body (contract; threat T-16). */
export const MAX_DATA_QUALITY_BODY_CHARACTERS = 2_000;

const badRequest = (field: string): DataQualityDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });

/** The first body property the contract does not declare, or a body that is not an object at all; undefined when the body is fine. */
function undeclaredBodyProblem(operation: DataQualityOperation, body: unknown): DataQualityDoorOutcome | undefined {
  const declared = BODY_PROPERTIES[operation] ?? [];
  if (typeof body !== "object" || body === null || Array.isArray(body)) return badRequest("body");
  const stray = Object.keys(body).find((name) => !declared.includes(name));
  return stray === undefined ? undefined : badRequest("body");
}

/** The doors that are built. An operation missing here answers 501 (`not_built`). Each door task adds its own line. */
export const BUILT_DATA_QUALITY_DOORS: Partial<Record<DataQualityOperation, DataQualityDoor>> = {};

export async function serveDataQualityDoor(services: DataQualityDoorServices, call: DataQualityDoorCall): Promise<DataQualityDoorOutcome> {
  const { operation } = call.route;
  const { refusal } = checkedQuery(call.query, QUERY_PARAMETERS[operation] ?? []);
  if (refusal) return refusal;
  if (dataQualityOperationTakesBody(operation)) {
    const stray = undeclaredBodyProblem(operation, call.body);
    if (stray) return stray;
  }
  const door = BUILT_DATA_QUALITY_DOORS[operation];
  return door ? door(services, call) : { kind: "not_built" };
}
