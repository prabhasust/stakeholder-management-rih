// F-015 T026/T027 (FR-005; ADR-F015-06; contracts/role-lens-ui.md section 8): the contract part of the lens coverage check.
// A read door is every `get`, and every `post` not declared `x-srih-door-kind: write`, of the served contracts. Each one carries
// `x-srih-role-lens` with one of four values: `required` (the door takes the lens), `served-by:<operationId>` (an All contexts
// read whose filtered form is another door), `not-a-list` (with `x-srih-role-lens-reason`) or `no-six-type-records`.
// Test-only: nothing under services/, apps/, mocks/ or connectors/ loads this file.
import { dereference, loadContractFile, operationsOf, type Json } from "./openapi-refs";

export interface ReadDoor {
  contract: string;
  operationId: string;
  method: string;
  path: string;
  marker: string | undefined;
  reason: string | undefined;
  /** The names of the query parameters the door takes. */
  queryNames: string[];
  /** The names of the properties of its request body, when it has one. */
  bodyNames: string[];
}

const MARKER = "x-srih-role-lens";

/** The query parameter names of an operation (path-level parameters included, references followed). */
function queryNamesOf(contract: string, item: Json, operation: Json): string[] {
  const parameters = [...((item.parameters ?? []) as unknown[]), ...((operation.parameters ?? []) as unknown[])];
  return parameters
    .map((parameter) => dereference(contract, parameter) as Json)
    .filter((parameter) => parameter.in === "query")
    .map((parameter) => String(parameter.name));
}

function bodyNamesOf(contract: string, operation: Json): string[] {
  const content = ((dereference(contract, operation.requestBody) as Json | undefined)?.content ?? {}) as Record<string, Json>;
  const schema = dereference(contract, content["application/json"]?.schema) as Json | undefined;
  return Object.keys((schema?.properties ?? {}) as Record<string, unknown>);
}

/** Every read door of the given contracts, with the marker it carries (undefined when it carries none). */
export function readDoorsOf(contracts: readonly string[]): ReadDoor[] {
  const doors: ReadDoor[] = [];
  for (const contract of contracts) {
    const document = loadContractFile(contract);
    for (const { method, path, operation } of operationsOf(document)) {
      const isRead = method === "GET" || (method === "POST" && operation["x-srih-door-kind"] !== "write");
      if (!isRead) continue;
      const item = ((document.paths ?? {}) as Record<string, Json>)[path];
      doors.push({
        contract, operationId: String(operation.operationId ?? `${method} ${path}`), method, path,
        marker: operation[MARKER] === undefined ? undefined : String(operation[MARKER]),
        reason: operation["x-srih-role-lens-reason"] === undefined ? undefined : String(operation["x-srih-role-lens-reason"]),
        queryNames: queryNamesOf(contract, item, operation), bodyNames: bodyNamesOf(contract, operation),
      });
    }
  }
  return doors;
}

const FIXED_MARKERS = new Set(["required", "not-a-list", "no-six-type-records"]);
const SERVED_BY = /^served-by:([A-Za-z][A-Za-z0-9]*)$/;

/**
 * Every way the doors break the convention, each naming its operation id (empty when they keep it). `pending` names list doors of
 * the six record types that were built by another feature before this check and do not take the lens yet (operation id to the
 * feature that owns the door): such a door has no marker, is named here, and must be marked once it takes the lens. A door that
 * is listed here but is marked, or is no door of these contracts, is a problem too, so the list cannot go stale.
 */
export function markerProblems(doors: readonly ReadDoor[], pending: ReadonlyMap<string, string> = new Map()): string[] {
  const problems: string[] = [];
  const byId = new Map(doors.map((door) => [door.operationId, door]));
  for (const id of pending.keys()) {
    const door = byId.get(id);
    if (door === undefined) problems.push(`${id}: named as pending but is no read door of the served contracts`);
    else if (door.marker !== undefined) problems.push(`${id}: named as pending but it carries ${MARKER}: ${door.marker}; take it off the pending list`);
  }
  for (const door of doors) {
    const label = `${door.operationId} (${door.method} ${door.path})`;
    if (door.marker === undefined && pending.has(door.operationId)) continue;
    if (door.marker === undefined) { problems.push(`${label}: no ${MARKER}`); continue; }
    const servedBy = SERVED_BY.exec(door.marker);
    if (!FIXED_MARKERS.has(door.marker) && servedBy === null) { problems.push(`${label}: ${MARKER} is "${door.marker}", not one of the four values`); continue; }
    if (door.marker === "not-a-list" && (door.reason ?? "").trim() === "") problems.push(`${label}: not-a-list needs x-srih-role-lens-reason`);
    if (door.marker === "required") {
      const takesQuery = door.queryNames.includes("internalRole") && door.queryNames.includes("externalRole");
      if (!takesQuery && !door.bodyNames.includes("lens")) problems.push(`${label}: required, but it takes neither internalRole and externalRole nor lens`);
    }
    if (servedBy !== null) {
      const target = byId.get(servedBy[1]);
      if (target === undefined) problems.push(`${label}: served-by names ${servedBy[1]}, which is no read door`);
      else if (target.marker !== "required") problems.push(`${label}: served-by ${servedBy[1]}, which is not required`);
    }
  }
  return problems;
}
