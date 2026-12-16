// F-031 T021 (FR-010, FR-021; NFR-SEC-02; contracts/data-quality-bff.openapi.yaml): the data quality and digest routes, and which
// function serves each operation. The routes live under /api/v1/data-quality, /api/v1/digest and /api/v1/me/digest-choice. A
// method and path the contract does not declare is not routed at all (the server answers it as it answers any unknown route),
// so there is no second way in. The doors themselves are built by the tasks that name them; an operation with no door yet
// answers 501, and the door inventory test lists exactly those.
// Two checks are made here, once, for every operation, before any door runs: a query parameter the contract does not declare
// (or one sent twice) is 400, and so is a body property it does not declare. Both name the thing at fault, never its value.
import { checkedQuery } from "./risk-door-call";
import type {
  DataQualityDoor, DataQualityDoorCall, DataQualityDoorOutcome, DataQualityDoorServices, DataQualityOperation, DataQualityRoute,
} from "./data-quality-door-call";
import { loggedDataQualityDoor, type DataQualityDoorLogWriter } from "./data-quality-door-logging";
import { getRecordDataQualityDoor } from "./data-quality-record-doors";
import { assignStewardDoor, listStewardCandidatesDoor } from "./data-quality-steward-doors";
import { listDataQualityItemsDoor } from "./data-quality-list-doors";
import { recertifyRecordDoor } from "./data-quality-recertify-door";
import { summaryDoor } from "./data-quality-summary-door";
import { changeDigestChoiceDoor, getDigestChoiceDoor, getWeeklyDigestDoor } from "./digest-doors";

export type { DataQualityDoor, DataQualityDoorCall, DataQualityDoorOutcome, DataQualityDoorServices, DataQualityOperation, DataQualityRoute };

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
  // internalRole and externalRole are F-015's role lens (T139): the owner ruled that this list takes it.
  listDataQualityItems: ["view", "pageSize", "cursor", "internalRole", "externalRole"],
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
export const BUILT_DATA_QUALITY_DOORS: Partial<Record<DataQualityOperation, DataQualityDoor>> = {
  getDataQualitySummary: summaryDoor,
  getRecordDataQuality: getRecordDataQualityDoor,
  recertifyRecord: recertifyRecordDoor,
  assignSteward: assignStewardDoor,
  listStewardCandidates: listStewardCandidatesDoor,
  listDataQualityItems: listDataQualityItemsDoor,
  getWeeklyDigest: getWeeklyDigestDoor,
  getDigestChoice: getDigestChoiceDoor,
  changeDigestChoice: changeDigestChoiceDoor,
};

/**
 * A server of these doors: the contract's checks of the query and body, then the door, all inside the logging wrapper (T114), so every call to every
 * operation, built or not, writes its one payload-free line. Tests give their own doors and writer; the app uses the built doors and standard output.
 */
export function dataQualityDoorServer(
  doors: Partial<Record<DataQualityOperation, DataQualityDoor>>,
  write?: DataQualityDoorLogWriter,
): DataQualityDoor {
  return (services, call) => {
    const { operation } = call.route;
    const checked: DataQualityDoor = async (inner, innerCall) => {
      const { refusal } = checkedQuery(innerCall.query, QUERY_PARAMETERS[operation] ?? []);
      if (refusal) return refusal;
      if (dataQualityOperationTakesBody(operation)) {
        const stray = undeclaredBodyProblem(operation, innerCall.body);
        if (stray) return stray;
      }
      const door = doors[operation];
      return door ? door(inner, innerCall) : { kind: "not_built" };
    };
    return loggedDataQualityDoor(operation, checked, write)(services, call);
  };
}

export const serveDataQualityDoor = dataQualityDoorServer(BUILT_DATA_QUALITY_DOORS);
