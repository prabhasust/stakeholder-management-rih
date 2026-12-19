// The reference-data routes (contracts/reference-data-bff.openapi.yaml; F-042 FR-005 to FR-008, FR-022):
//   GET  /api/v1/reference-data/{table}?after=      readReferencePage
//   POST /api/v1/reference-data/queries/{name}      runReferenceQuery
// Both read the client's reference database as the signed-in person, through the gateway. The server has already taken the five
// request steps (request id, rate limit, query and body limits, sign-in, hub membership) before this runs. Here: the input
// limits, the person's rights, one settings read, the gateway, and the answer. Nothing is kept (FR-008).
import { entryDetailOf } from "../access/refusal-log";
import { isCursor, NAMED_QUERIES, problemWithQuery, type NamedQueryRequest } from "../../../../connectors/reference-database/named-queries";
import { REFERENCE_TABLES, type ReferenceDatabasePort, type ReferenceTable } from "../../../../connectors/reference-database/port";
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import type { SecurityEvent } from "../../../../packages/security-domain/src/ports/records";
import type { VerifiedClaims } from "../auth/token-verifier";
import { createRegisterReader, type RegisterReadServices } from "../register/register-reads";
import { problemOfStoreFailure } from "./register-problems";
import type { RegisterDoorOutcome } from "./register-door-call";
import { checkedQuery } from "./risk-door-call";
import { createReferenceDataGateway, type ReferenceAnswer, type ReferenceGatewayLogEntry } from "../reference-data/reference-data-gateway";
import { REFERENCE_REASON_TEXT } from "../reference-data/limits";

export type ReferenceRoute =
  | { operation: "readReferencePage"; table: string }
  | { operation: "runReferenceQuery"; name: string };

const PAGE_ADDRESS = /^\/api\/v1\/reference-data\/([^/]+)$/;
const QUERY_ADDRESS = /^\/api\/v1\/reference-data\/queries\/([^/]+)$/;

/** The route an address names; undefined for an address this feature does not serve. */
export function referenceDataRouteOf(method: string, pathname: string): ReferenceRoute | undefined {
  if (method === "POST") {
    const query = QUERY_ADDRESS.exec(pathname);
    return query ? { operation: "runReferenceQuery", name: query[1] } : undefined;
  }
  if (method !== "GET") return undefined;
  const page = PAGE_ADDRESS.exec(pathname);
  return page ? { operation: "readReferencePage", table: page[1] } : undefined;
}

/**
 * What the started system gives the routes (built by the system definition in simulated mode only, or by a test): the database
 * port and the person's token for it. Absent, every request is answered `not_available` and no gateway is built (fail closed).
 */
export interface ReferenceDataServices {
  database: ReferenceDatabasePort;
  /** The person's token for the database's audience, or undefined when they have none (the route then answers unavailable). */
  tokenFor(claims: { oid: string }): string | undefined;
  /** Where `flow.failed` goes. Default: the F-008 outbox the server was given. */
  sendSecurityEvent?: (event: SecurityEvent) => void | Promise<void>;
  log?: (entry: ReferenceGatewayLogEntry) => void;
}

export interface ReferenceDoorServices extends RegisterReadServices {
  referenceData?: ReferenceDataServices;
  securityEvents?: SecurityEventOutbox;
}

export interface ReferenceCall {
  route: ReferenceRoute;
  query: URLSearchParams;
  claims: VerifiedClaims;
  requestId: string;
  body: unknown;
  /** `Date.now()` when the request began: what the 1,500 ms answer is counted from (P-05). */
  startedAt?: number;
}

const ok = (body: unknown): RegisterDoorOutcome => ({ kind: "ok", body });
const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
const problem = (kind: "unavailable" | "not_allowed" | "log_unavailable"): RegisterDoorOutcome => ({ kind: "problem", problem: { kind } });

/** A body shaped as the contract's ReferenceAnswer: the gateway's answer, and this request's id. */
function replyOf(answer: Exclude<ReferenceAnswer, { status: "log_unavailable" }>, requestId: string): RegisterDoorOutcome {
  return ok({ ...answer, requestId });
}

/** The request of a named-query call, from the path name and the body, or the first field that breaks the list. */
function queryRequestOf(name: string, body: unknown): { request: NamedQueryRequest } | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  if (!Object.hasOwn(NAMED_QUERIES, name)) return { field: "name" };
  const { after, ...parameters } = body as Record<string, unknown>;
  const request = { name, parameters, ...(after === undefined ? {} : { after }) };
  const bad = problemWithQuery(request);
  return bad === undefined ? { request: request as NamedQueryRequest } : { field: bad };
}

/** One call of a reference-data route, for a signed-in user. */
export async function serveReferenceData(services: ReferenceDoorServices, call: ReferenceCall): Promise<RegisterDoorOutcome> {
  const { route, claims, requestId } = call;
  // No services means this is not a simulated start (or the database was not set up): nothing is read, and nothing is built.
  if (!services.referenceData) {
    return ok({ status: "not_available", requestId, reason: { code: "database_unavailable", text: REFERENCE_REASON_TEXT.database_unavailable } });
  }

  // Input limits come first (contract order): nothing is asked of any service for a request that breaks them.
  const { values, refusal } = checkedQuery(call.query, route.operation === "readReferencePage" ? ["after"] : []);
  if (refusal) return refusal as RegisterDoorOutcome;
  let table: ReferenceTable;
  let request: NamedQueryRequest | undefined;
  if (route.operation === "readReferencePage") {
    if (!REFERENCE_TABLES.includes(route.table as ReferenceTable)) return refused("table");
    table = route.table as ReferenceTable;
    if (values.after !== undefined && !isCursor(values.after)) return refused("after");
  } else {
    const parsed = queryRequestOf(route.name, call.body);
    if ("field" in parsed) return refused(parsed.field);
    request = parsed.request;
    table = request.name === "sites-for-project" ? "sites" : "projects";
  }

  const token = services.referenceData.tokenFor(claims);
  const reader = createRegisterReader(services, claims, requestId, services.access.registerStore);
  if (token === undefined || !reader) return problem("unavailable");
  // One settings read decides this whole request (who the person is, what is ring-fenced); a failed read is a store failure, not a refusal.
  const access = await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure) return { kind: "problem", problem: problemOfStoreFailure(settingsFailure, "many") };
  const ringFencedScopes = reader.request.settings?.["access.ringFencedScopes"];
  if (ringFencedScopes === undefined) return problem("unavailable");
  const { accessLog, diagnostics } = reader.request.dependencies;
  // A person with no hub role is refused and the refusal is logged; nothing is read from the database.
  if (access.roles.length === 0) {
    const written = await accessLog.write({
      caller: { objectId: claims.oid }, requestId, action: "read", outcome: "refused", receipt: "role",
      recordTable: `reference_${table}`, recordIds: [], recordCount: 0, fieldNames: [], detail: entryDetailOf(requestId),
    });
    return problem(written.written ? "not_allowed" : "log_unavailable");
  }

  const sendSecurityEvent = services.referenceData.sendSecurityEvent
    ?? (async (event: SecurityEvent) => { await services.securityEvents?.insert(`reference-read-${requestId}`, event, new Date().toISOString()); });
  const gateway = createReferenceDataGateway({ database: services.referenceData.database, sendSecurityEvent, log: services.referenceData.log });
  const forUser = gateway.forUser({
    reference: claims.oid, token, access, ringFencedScopes, requestStartedAt: call.startedAt,
    async logRingFenced(loggedTable, count) {
      // The log's id column takes uuids only, so the entry names the table and the count and no row (data-model 9.1).
      const written = await accessLog.write({
        caller: { objectId: claims.oid }, requestId, action: "read", outcome: "allowed", receipt: "scope",
        recordTable: `reference_${loggedTable}`, recordIds: [], recordCount: count, fieldNames: [], detail: entryDetailOf(requestId),
      });
      if (!written.written) diagnostics.record("log_unavailable", requestId);
      return written.written;
    },
    onRowRefused: () => diagnostics.record("access.mismatch", requestId),
  }, requestId);
  const answer = request === undefined ? await forUser.readPage(table, values.after) : await forUser.runQuery(request);

  return answer.status === "log_unavailable" ? problem("log_unavailable") : replyOf(answer, requestId);
}
