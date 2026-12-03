// POST /api/v1/records/{table}/{id}/scope-change (T077; FR-013, FR-014, FR-034; contracts/access-bff.openapi.yaml
// changeRecordScopeAndSensitivity). Checks the input limits, then hands the change to AccessControlledRecords, which
// decides it (AM-07) and asks the store's bound action to move the record, its children and its links in one step
// (RS-14). The store writes the `scope-change` entry inside that step; the BFF sends permission.change after it.
// A timeout or a throttle is answered 503 "outcome unknown": the action is never sent twice, and the caller looks at the
// record before trying again.
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import { kindClassOf, SENSITIVITY_LEVELS, type ScopeChangeTarget } from "../../../../packages/access-model";
import { TABLE_RULES } from "../../../../packages/canonical-model/table-rules";
import { TABLE_NAMES, type TableName } from "../../../../packages/canonical-model/types";
import type { ScopeChangeResult } from "../../../../connectors/record-store/port";
import { storeTableOf, type AccessCaller, type AccessControlledRecords } from "../access/access-controlled-records";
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
const SCOPED_RULES: readonly string[] = ["no-parent", "child-of", "link-stricter"];

const problem = (kind: ProblemKind, field?: string): RouteOutcome => ({ kind: "problem", problem: kind, field });

/** The reply problem for each failure AccessControlledRecords can give. */
const PROBLEM_OF_CATEGORY: Partial<Record<SharedErrorCategory, ProblemKind>> = {
  not_found: "not_found",
  not_allowed: "not_allowed",
  forbidden: "not_allowed",
  bad_data: "bad_request",
  conflict: "conflict",
  log_unavailable: "log_unavailable",
  timeout: "outcome_unknown",
  throttled: "outcome_unknown",
};

/** Builds AccessControlledRecords for one caller (the server gives it the request's services). */
export type RecordsForCaller = (caller: AccessCaller) => AccessControlledRecords;

export async function changeRecordScopeAndSensitivity(
  services: BackendAccessServices, recordsFor: RecordsForCaller, claims: VerifiedClaims, requestId: string, request: ScopeChangeRequest,
): Promise<RouteOutcome> {
  const checked = checkedRequest(request);
  if ("kind" in checked) return checked;
  const token = services.storeTokenFor(claims);
  if (token === undefined) return problem("unavailable");

  const records = recordsFor({ objectId: claims.oid, tokenGroups: claims.groups, requestId, signedInUser: { reference: claims.oid, token } });
  const changed = await records.changeScopeAndSensitivity(checked.table, request.id, checked.version, checked.target);
  return outcomeOf(changed, request.id, checked.target);
}

/** The input limits of the contract; a value outside them is 400 naming the parameter or property. */
function checkedRequest(request: ScopeChangeRequest): { table: TableName; version: string; target: ScopeChangeTarget } | RouteOutcome {
  if (!isScopedTable(request.table)) return problem("bad_request", "table");
  if (!UUID.test(request.id)) return problem("bad_request", "id");
  if (request.idempotencyKey === undefined || !UUID.test(request.idempotencyKey)) return problem("bad_request", "Idempotency-Key");
  const { body } = request;
  if (!hasOnlyProperties(body, ["version", "scope", "sensitivity"])) return problem("bad_request", "body");
  const { version, scope, sensitivity } = body;
  if (typeof version !== "string" || version === "" || version.length > MAX_VERSION_CHARACTERS) return problem("bad_request", "version");
  if (!TEAM_SCOPES.includes(String(scope))) return problem("bad_request", "scope");
  if (!(SENSITIVITY_LEVELS as readonly string[]).includes(String(sensitivity))) return problem("bad_request", "sensitivity");
  return { table: request.table, version, target: { scope, sensitivity } as ScopeChangeTarget };
}

function isScopedTable(table: string): table is TableName {
  if (!(TABLE_NAMES as readonly string[]).includes(table)) return false;
  const name = table as TableName;
  return SCOPED_RULES.includes(TABLE_RULES[name].kind) && kindClassOf(storeTableOf(name)) === "business";
}

function outcomeOf(changed: ConnectorResult<ScopeChangeResult>, id: string, target: ScopeChangeTarget): RouteOutcome {
  if (changed.status === "failure") {
    const kind = PROBLEM_OF_CATEGORY[changed.error.category] ?? "unavailable";
    return problem(kind, kind === "bad_request" ? changed.error.fieldName : undefined);
  }
  const { version, childrenReset, linksReset, documentsHeld } = changed.value;
  return { kind: "reply", body: { id, version, scope: target.scope, sensitivity: target.sensitivity, childrenReset, linksReset, documentsHeld } };
}
