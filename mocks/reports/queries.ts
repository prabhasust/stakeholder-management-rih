// The three vendor operations of the reports mock (F-027 mock specification "Routes"; RPT-02, RPT-05 to RPT-07). The
// addresses, the request checks and the data classes all come from the one vendor contract file, which the connector
// reads too (SIM-CON-03, SIM-MCK-01).
import { loadReportsMapping, VENDOR_CONTRACT_PATH } from "../../connectors/reports/mapping";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { loadContractChecks } from "../shared/contract-checks";
import { vendorError, type MockReply } from "./faults";
import { rulesGive, rulesOfViewer } from "./row-rules";
import type { ReportsRunState } from "./run-state";

/** `load` runs on the first call only. */
function once<T>(load: () => T): () => T {
  let loaded: T | undefined;
  return () => (loaded ??= load());
}

// Both are read when first needed, not when this file is imported: the local command imports every mock, also for a
// smoke start from a folder that holds none of this feature's contract files.
const contractChecks = once(() => loadContractChecks(VENDOR_CONTRACT_PATH));
/** The class of every field the interface has, keyed as the connector's data-class filter names it (RPT-10). */
const fieldClasses = once(() => loadReportsMapping().outgoingDataClasses);
const QUERY_OF_TABLE = /^EVALUATE '(\w+)'$/;
/** Headers the contract declares; any other header is the HTTP layer's own and is not recorded. */
const CONTRACT_HEADERS = ["x-ms-client-request-id", "x-srih-mock-run"];

export interface VendorRoute {
  operationId: "getReportInGroup" | "executeQueries" | "getRefreshHistory";
  method: string;
  /** The contract's path template, such as `/v1.0/myorg/groups/{groupId}/reports/{reportId}`. */
  path: string;
  pattern: RegExp;
}

/** One route for each operation of the contract, so the mock serves its paths and no other. */
export function vendorRoutes(): VendorRoute[] {
  const paths = loadOpenApiContract(VENDOR_CONTRACT_PATH).document.paths as Record<string, Record<string, { operationId?: VendorRoute["operationId"] }>>;
  return Object.entries(paths).flatMap(([path, item]) => Object.entries(item)
    .filter(([key]) => key !== "parameters")
    .map(([method, operation]) => ({
      operationId: operation.operationId!,
      method: method.toUpperCase(),
      path,
      pattern: new RegExp(`^${path.replace(/\{(\w+)\}/g, "(?<$1>[^/]+)")}$`),
    })));
}

/** One request to a vendor route, read. */
export interface VendorCall {
  route: VendorRoute;
  /** The ids in the address. */
  ids: Record<string, string>;
  query: URLSearchParams;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
}

/** The table a body asks for, or undefined when it is not the one fixed query shape (RPT-05). */
export function tableOfBody(call: VendorCall): string | undefined {
  if (call.route.operationId !== "executeQueries") return undefined;
  if (contractChecks().refusalOfBody(call.route.path, "post", call.body) !== undefined) return undefined;
  const { queries } = call.body as { queries: Array<{ query: string }> };
  return QUERY_OF_TABLE.exec(queries[0].query)?.[1];
}

/** RPT-06: whether every id in the address is the seed's. */
export function addressesTheReport(call: VendorCall, state: ReportsRunState): boolean {
  return Object.entries(call.ids).every(([name, id]) => id === state.report[name as "groupId" | "reportId" | "datasetId"]);
}

const objectOf = (value: unknown): Record<string, unknown> =>
  (typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {});

/** The names of the fields in a body, in the form the contract's classes are keyed by. Never a value. */
function bodyFieldNames(body: unknown): string[] {
  return Object.entries(objectOf(body)).flatMap(([name, value]) => {
    if (name === "queries" && Array.isArray(value)) return value.flatMap((query) => Object.keys(objectOf(query)).map((key) => `queries[].${key}`));
    if (name === "serializerSettings") return Object.keys(objectOf(value)).map((key) => `serializerSettings.${key}`);
    return [name];
  });
}

/** RPT-10: every field received, by name and data class. */
export function receivedFields(call: VendorCall): { fieldNames: string[]; dataClasses: string[] } {
  const fieldNames = [
    ...Object.keys(call.ids),
    ...CONTRACT_HEADERS.filter((name) => call.headers[name] !== undefined),
    ...call.query.keys(),
    ...bodyFieldNames(call.body),
  ];
  return { fieldNames, dataClasses: fieldNames.map((name) => fieldClasses()[name] ?? "unclassified") };
}

const ok = (body: unknown, rowCount = 0): MockReply => ({ status: 200, body, rowCount });

function viewerRows(call: VendorCall, state: ReportsRunState, groupIds: readonly string[], rowCap: number): MockReply {
  const table = tableOfBody(call);
  if (table === undefined) return vendorError(400, "BadRequest", "The query is not one this dataset serves.");
  const rules = rulesOfViewer(groupIds, state.rowRules);
  const rows = state.rowsOf(table).filter((row) => rulesGive(rules, String(row[`${table}[scope]`]), String(row[`${table}[sensitivity]`])));
  if (rows.length > rowCap) return vendorError(400, "TooManyRows", "The query gives more rows than the service returns.");
  return ok({ results: [{ tables: [{ rows }] }] }, rows.length);
}

/** The reply of one operation for a viewer in these directory groups, when no fault is switched on. */
export function answerVendorCall(call: VendorCall, state: ReportsRunState, groupIds: readonly string[], rowCap: number): MockReply {
  if (!addressesTheReport(call, state)) return vendorError(404, "ItemNotFound", "There is no such item.");
  if (call.headers["x-ms-client-request-id"] === undefined) return vendorError(400, "BadRequest", "The request id is missing.");

  if (call.route.operationId === "executeQueries") return viewerRows(call, state, groupIds, rowCap);
  if (call.route.operationId === "getReportInGroup") {
    const { reportId, name, datasetId } = state.report;
    // The real service also sends addresses of the report; the hub drops them (no report is embedded, ADR-F027-01).
    return ok({ id: reportId, name, datasetId, webUrl: "https://127.0.0.1/simulated-report", embedUrl: "https://127.0.0.1/simulated-embed" });
  }
  if (contractChecks().refusalOfParameter(call.route.path, "get", "$top", call.query.get("$top") ?? "") !== undefined) {
    return vendorError(400, "BadRequest", "The refresh history is read with $top=1.");
  }
  return ok({ value: [{ status: state.refresh.status, endTime: state.refresh.endTime }] });
}
