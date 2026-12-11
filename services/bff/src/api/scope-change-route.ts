// POST /api/v1/records/{table}/{id}/scope-change (FR-013, FR-014, FR-034; contracts/access-bff.openapi.yaml
// changeRecordScopeAndSensitivity).
//
// Not yet built: the scope change moved to F-049 "Access settings restore, scope change and impact" (CR-F006-04, pr
// feedback 2 items 5 and 6). Until F-049 is built this route checks the contract's input limits and then refuses every
// caller with 403, one `refused` entry and one access.denied, before any store call: a half-built change must never
// move a record part-way. The connector's bound action and AccessControlledRecords.changeScopeAndSensitivity stay
// in place for F-049; no route reaches them.
import { kindClassOf, SENSITIVITY_LEVELS } from "../../../../packages/access-model";
import { TABLE_RULES } from "../../../../packages/canonical-model/table-rules";
import { TABLE_NAMES, type TableName } from "../../../../packages/canonical-model/types";
import { storeTableOf } from "../access/access-controlled-records";
import { logRefusal } from "../access/refusal-log";
import type { VerifiedClaims } from "../auth/token-verifier";
import { hasOnlyProperties } from "./access-request-validation";
import type { RouteOutcome } from "./access-settings-routes";
import type { BackendAccessServices } from "./me-access-route";
import type { ProblemKind } from "./problem";

/** The parts of the request the route reads; the server takes them from the path, the headers and the body. */
export interface ScopeChangeRequest {
  table: string;
  id: string;
  idempotencyKey: string | undefined;
  body: unknown;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_VERSION_CHARACTERS = 100;
const TEAM_SCOPES: readonly string[] = ["network", "retail-facing"];
/**
 * The tables a scope change may name: business records with a scope of their own, and the children and links whose
 * request is refused naming `scope` (Story 3 scenario 7). Any other table is outside the input limits.
 */
// F-015: a role suggestion (`suggestion-stricter`) is a child like the others, so a request to change its own scope is
// still refused naming `scope` (CR-F015-03 A).
const SCOPED_RULES: readonly string[] = ["no-parent", "child-of", "link-stricter", "suggestion-stricter"];

const problem = (kind: ProblemKind, field?: string): RouteOutcome => ({ kind: "problem", problem: kind, field });

export async function changeRecordScopeAndSensitivity(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, request: ScopeChangeRequest,
): Promise<RouteOutcome> {
  const checked = checkedRequest(request);
  if (checked !== undefined) return checked;
  return refuseScopeChange(services, claims, requestId, request.table as TableName, request.id);
}

/**
 * The access decision of this route, also run before a kept reply is replayed (pr feedback 2 item 1). Until F-049 it
 * refuses every caller: the entry names the action, the table and the record asked for, and no store call is made.
 * A refusal that cannot be logged is 503, as for every refusal.
 */
export async function refuseScopeChange(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, table: TableName, id: string,
): Promise<RouteOutcome> {
  const logged = await logRefusal(services, {
    objectId: claims.oid, requestId, action: "scope-change", receipt: "action", recordTable: storeTableOf(table), recordId: id,
  });
  return problem(logged ? "not_allowed" : "log_unavailable");
}

/** The input limits of the contract; a value outside them is 400 naming the parameter or property. */
function checkedRequest(request: ScopeChangeRequest): RouteOutcome | undefined {
  if (!isScopedTable(request.table)) return problem("bad_request", "table");
  if (!UUID.test(request.id)) return problem("bad_request", "id");
  if (request.idempotencyKey === undefined || !UUID.test(request.idempotencyKey)) return problem("bad_request", "Idempotency-Key");
  const { body } = request;
  if (!hasOnlyProperties(body, ["version", "scope", "sensitivity"])) return problem("bad_request", "body");
  const { version, scope, sensitivity } = body;
  if (typeof version !== "string" || version === "" || version.length > MAX_VERSION_CHARACTERS) return problem("bad_request", "version");
  if (!TEAM_SCOPES.includes(String(scope))) return problem("bad_request", "scope");
  if (!(SENSITIVITY_LEVELS as readonly string[]).includes(String(sensitivity))) return problem("bad_request", "sensitivity");
  return undefined;
}

export function isScopedTable(table: string): table is TableName {
  if (!(TABLE_NAMES as readonly string[]).includes(table)) return false;
  const name = table as TableName;
  return SCOPED_RULES.includes(TABLE_RULES[name].kind) && kindClassOf(storeTableOf(name)) === "business";
}
