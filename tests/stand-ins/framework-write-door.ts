// The test-only proving write door (F-013 DEC-F013-01, ADR-F013-04, research R-11; FR-022 to FR-028, NFR-INT-03,
// SC-005; TS-17, TS-25, TS-26, TS-38). NOT a product door: F-013 adds no door that changes records (FR-028). It exists
// so the form building block can be proved end to end against the records mock in each fault mode, through the real
// backend pipeline (request id, rate limit, token checks) and CON-08. Recorded as GAP-F013-01: F-014's first write door
// repeats Story 4 scenarios 2 to 11 through its own door.
//
// It is mounted only by `startSystem({ provingWriteDoor: true })` through the backend's `testRoutes`, which the backend
// refuses unless the mode is simulated and SRIH_TEST_HARNESS=1 (LS-08, threat T-08). Nothing under services/, apps/ or
// scripts/start-local.ts may import this file (TS-30).
//
//   PATCH /api/test/records/{table}/{id}         one field: { "field": "title", "value": "…" }, with If-Match and Idempotency-Key
//   POST  /api/test/records/{table}/{id}/links   one link:  { "relationship": "consulted", "targetId": "<uuid>" }, with Idempotency-Key
//
// Order on every call (P7, F-006's `idempotent-replies.ts`): input limits → F-006's `edit` decision on the record, as the
// signed-in user (a refusal is access-logged on every call, repeats included) → a kept first reply for this caller and
// key, if any → the change through F-006's AccessControlledRecords (which decides again and logs the change).
import type { IncomingMessage, ServerResponse } from "node:http";
import { decideAction, kindClassOf, refusal, type UserAccess } from "../../packages/access-model";
import { TABLE_FIELDS, type TableName } from "../../packages/canonical-model/types";
import type { ConnectorFailureResult, ConnectorResult } from "../../connectors/shared/result";
import type { Relationship } from "../../connectors/record-store/port";
import { createAccessControlledRecords } from "../../services/bff/src/access/access-controlled-records";
import { refuse, withChangeLogged } from "../../services/bff/src/access/access-logging-steps";
import { createAccessRequest, roleStep, userAccess, type AccessRequest } from "../../services/bff/src/access/access-request";
import { createAccessSettingsReader, type AccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { factFieldsOf, factsOf, storeTableOf } from "../../services/bff/src/access/record-facts";
import { hasOnlyProperties, readJsonBody } from "../../services/bff/src/api/access-request-validation";
import { sendJson } from "../../services/bff/src/api/access-settings-routes";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { sendProblem, type ProblemKind } from "../../services/bff/src/api/problem";
import { recordDoorFieldsOf } from "../../services/bff/src/records/record-door-fields";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import type { TestRouteCall, TestRoutes } from "../../services/bff/src/server";

const FIELD_PATH = /^\/api\/test\/records\/([a-z][a-z-]{0,39})\/([^/]+)$/;
const LINK_PATH = /^\/api\/test\/records\/([a-z][a-z-]{0,39})\/([^/]+)\/links$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY_CHARACTERS = 8000;
const MAX_VALUE_CHARACTERS = 4000;
const MAX_VERSION_CHARACTERS = 100;
/** Fields a change may never name: the decision's own facts and the store's state (FR-032, threat T-06). */
const NOT_CHANGEABLE = ["id", "scope", "owningTeam", "sensitivity", "state", "responsiblePerson"];
const RELATIONSHIPS: readonly Relationship[] = ["topics", "consulted", "informed"];

type Outcome =
  | { kind: "ok"; body: Record<string, unknown> }
  | { kind: "problem"; problem: ProblemKind; field?: string; retryAfterSeconds?: number };

const problem = (kind: ProblemKind, field?: string): Outcome => ({ kind: "problem", problem: kind, field });

/** The parsed parts of one call, after the input limits. */
interface CheckedCall {
  route: "field" | "link";
  table: TableName;
  id: string;
  idempotencyKey: string;
  version?: string;
  changes?: Record<string, string>;
  link?: { relationship: Relationship; targetId: string };
}

/** Builds the door's routes. Each door keeps its own first replies (24 hours, this process only). */
export function createFrameworkWriteDoor(): TestRoutes {
  const replies = createIdempotentReplies<Outcome>();
  const settingsReader = createAccessSettingsReader();
  const diagnostics = createAccessDiagnostics();

  return async (request, response, call) => {
    const route = routeOf(request.method, call.url.pathname);
    if (route === undefined) return false;
    const checked = await checkedCall(request, route);
    if ("kind" in checked) return send(response, checked, call.requestId);
    send(response, await decidedChange(checked, call, replies, settingsReader, diagnostics), call.requestId);
    return true;
  };
}

function routeOf(method: string | undefined, path: string): { route: "field" | "link"; table: string; id: string } | undefined {
  const link = LINK_PATH.exec(path);
  if (method === "POST" && link) return { route: "link", table: link[1], id: link[2] };
  const field = FIELD_PATH.exec(path);
  if (method === "PATCH" && field) return { route: "field", table: field[1], id: field[2] };
  return undefined;
}

/** The input limits; a value outside them is 400 naming the parameter, header or property. */
async function checkedCall(
  request: IncomingMessage, route: { route: "field" | "link"; table: string; id: string },
): Promise<CheckedCall | Outcome> {
  if (recordDoorFieldsOf(route.table) === undefined) return problem("bad_request", "table");
  const table = route.table as TableName;
  if (!UUID.test(route.id)) return problem("bad_request", "id");
  const idempotencyKey = headerOf(request, "idempotency-key");
  if (idempotencyKey === undefined || !UUID.test(idempotencyKey)) return problem("bad_request", "Idempotency-Key");
  const read = await readJsonBody(request, MAX_BODY_CHARACTERS);
  if (!read.ok) return problem("bad_request", "body");

  if (route.route === "link") {
    if (!hasOnlyProperties(read.value, ["relationship", "targetId"])) return problem("bad_request", "body");
    const { relationship, targetId } = read.value;
    if (!RELATIONSHIPS.includes(relationship as Relationship)) return problem("bad_request", "relationship");
    if (typeof targetId !== "string" || !UUID.test(targetId)) return problem("bad_request", "targetId");
    return { route: "link", table, id: route.id, idempotencyKey, link: { relationship: relationship as Relationship, targetId } };
  }

  const version = headerOf(request, "if-match");
  if (version === undefined || version === "" || version.length > MAX_VERSION_CHARACTERS) return problem("bad_request", "If-Match");
  if (!hasOnlyProperties(read.value, ["field", "value"])) return problem("bad_request", "body");
  const { field, value } = read.value;
  if (typeof field !== "string" || !(TABLE_FIELDS[table] ?? []).includes(field) || NOT_CHANGEABLE.includes(field)) return problem("bad_request", "field");
  if (typeof value !== "string" || value.length > MAX_VALUE_CHARACTERS) return problem("bad_request", field);
  return { route: "field", table, id: route.id, idempotencyKey, version, changes: { [field]: value } };
}

function headerOf(request: IncomingMessage, name: string): string | undefined {
  const value = request.headers[name];
  return typeof value === "string" ? value : undefined;
}

/** Decides, then replays the first reply or makes the change. */
async function decidedChange(
  checked: CheckedCall, call: TestRouteCall, replies: ReturnType<typeof createIdempotentReplies<Outcome>>,
  settingsReader: ReturnType<typeof createAccessSettingsReader>, diagnostics: ReturnType<typeof createAccessDiagnostics>,
): Promise<Outcome> {
  const access = call.access;
  const token = access?.storeTokenFor(call.claims);
  if (access === undefined || token === undefined) return problem("unavailable");
  const caller = { objectId: call.claims.oid, tokenGroups: call.claims.groups, requestId: call.requestId, signedInUser: { reference: call.claims.oid, token } };
  // The settings read is watched, as the read doors watch it (record-doors.ts `accessRequestOf`, research R-10): when
  // the store fails during it, F-006 rightly gives no access, and the caller is told what really happened.
  let settingsFailure: ConnectorFailureResult | undefined;
  const watchedReader: AccessSettingsReader = {
    read(store) {
      settingsFailure = undefined;
      return settingsReader.read({
        listRecords: async (...rest) => {
          const listed = await store.listRecords(...rest);
          if (listed.status === "failure") settingsFailure = listed;
          return listed;
        },
      });
    },
  };
  const dependencies = { ...access, settingsReader: watchedReader, diagnostics };

  // 1. The decision, on every call: a refused repeat is refused (and logged) again, never replayed (P7).
  const decided = await editDecision(createAccessRequest(dependencies, caller), checked.table, checked.id);
  if (decided !== undefined) return settingsFailure === undefined ? decided : outcomeOf(settingsFailure, () => ({}));

  // 2. A repeat of a call that succeeded gets the first reply, with no store call.
  const routeKey = `${checked.route} ${checked.table} ${checked.id}`;
  const kept = replies.replayOf(call.claims.oid, routeKey, checked.idempotencyKey);
  if (kept !== undefined) return kept;

  // 3. The change, through F-006 (which decides again and writes the change's access-log entry).
  const records = createAccessControlledRecords(dependencies).forCaller(caller);
  const changed = checked.route === "field"
    ? outcomeOf(await records.update(checked.table, checked.id, checked.version!, checked.changes!), (value) => ({ id: checked.id, version: value.version }))
    : outcomeOf(await linkThroughStore(createAccessRequest(dependencies, caller), checked), () => ({ id: checked.id }));
  const outcome = changed.kind === "problem" && settingsFailure !== undefined ? outcomeOf(settingsFailure, () => ({})) : changed;
  // Only a success is kept: a failed change changed nothing, so its retry is decided and tried again.
  if (outcome.kind === "ok") replies.keep(call.claims.oid, routeKey, checked.idempotencyKey, outcome);
  return outcome;
}

/**
 * F-006's `edit` decision on one record, as its `updateRecord` makes it (access-changes.ts `decideChange`): the role
 * step, then the record's facts read as the user, then `decideAction`. A refusal is logged and returned as a problem.
 */
async function editDecision(request: AccessRequest, table: TableName, id: string): Promise<Outcome | undefined> {
  const user: UserAccess = await userAccess(request);
  const storeTable = storeTableOf(table);
  const early = roleStep(user, "edit", kindClassOf(storeTable));
  if (early) return outcomeOf(await refuse(request, "update", "edit", storeTable, early, id), () => ({}));
  const read = await request.store.readRecord(table, id, factFieldsOf(table));
  if (read.status === "failure" && read.error.category !== "not_found") return outcomeOf(read, () => ({}));
  const decision = read.status === "success" ? decideAction(user, "edit", factsOf(table, read.value)) : refusal("not_found");
  if (decision.allowed) return undefined;
  return outcomeOf(await refuse(request, "update", "edit", storeTable, decision, id), () => ({}));
}

/** One link through the store as the user, logged as F-006 logs a change (the decision was made before). */
function linkThroughStore(request: AccessRequest, checked: CheckedCall): Promise<ConnectorResult<Record<string, never>>> {
  return withChangeLogged(request, {
    operation: "associate", action: "edit", storeTable: storeTableOf(checked.table), id: checked.id,
    call: () => request.store.associate(checked.table, checked.id, checked.link!.relationship, checked.link!.targetId),
  });
}

/**
 * A connector result as the door's reply. A store that timed out may have made the change: `outcome_unknown`, never
 * "saved" (Story 4 scenario 5, TS-38). A timeout on any store call of a change is reported so, the reads before it
 * included: the door does not tell a slow store's reads from its write, and "could not confirm" never claims a save.
 * A record the user may not see is `not_found`, the same as a missing one (FR-020).
 */
function outcomeOf<T>(result: ConnectorResult<T>, body: (value: T) => Record<string, unknown>): Outcome {
  if (result.status === "success") return { kind: "ok", body: body(result.value) };
  const { category, fieldName, retryAfterMilliseconds } = result.error;
  switch (category) {
    case "not_found": return problem("not_found");
    case "not_allowed": case "forbidden": return problem("not_allowed");
    case "unauthorised": return problem("not_signed_in");
    case "conflict": return problem("conflict");
    case "log_unavailable": return problem("log_unavailable");
    case "timeout": return problem("outcome_unknown");
    case "throttled": {
      // Retry-After from 1 to 60 seconds, as the read doors give it (record-door-problems.ts).
      const seconds = Math.ceil((retryAfterMilliseconds ?? 30_000) / 1000);
      return { kind: "problem", problem: "throttled", retryAfterSeconds: Math.min(Math.max(seconds, 1), 60) };
    }
    case "bad_data": return fieldName ? problem("bad_request", fieldName) : problem("unavailable");
    default: return problem("unavailable");
  }
}

function send(response: ServerResponse, outcome: Outcome, requestId: string): true {
  if (outcome.kind === "ok") sendJson(response, outcome.body, requestId);
  else sendProblem(response, outcome.problem, requestId, outcome.retryAfterSeconds, outcome.field);
  return true;
}
