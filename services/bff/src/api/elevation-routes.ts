// The elevation operations of the backend-for-frontend (FR-002, FR-008, FR-010; contracts/elevation-api.openapi.yaml).
// This file only turns HTTP into calls on packages/security-domain and back; the rules are there, not here.
// Who is calling comes only from the validated token, never from the body (BE-09). Approval is not an operation:
// the client approver acts in the privileged access tool and the hub reads the outcome (FR-003).
// Until F-004's authenticator is merged these routes are exercised only through tests.
import type { IncomingMessage, ServerResponse } from "node:http";
import { getAccessReport, type InvalidReport } from "../../../../packages/security-domain/src/elevation/access-report";
import { deriveElevationView } from "../../../../packages/security-domain/src/elevation/derive-view";
import { endElevationEarly } from "../../../../packages/security-domain/src/elevation/end-early";
import { ELEVATION_TABLE, type ElevationDependencies } from "../../../../packages/security-domain/src/elevation/elevation-events";
import { submitElevationRequest, type SubmitSettings } from "../../../../packages/security-domain/src/elevation/submit-request";
import { enqueueSecurityEvent } from "../../../../packages/security-domain/src/events/outbox";
import type { Caller, CallerAuthenticator, PrivilegedAccessPort } from "../../../../packages/security-domain/src/ports";

/** Hub role identifiers as F-006's approved spec names them (`support_admin`, `compliance_reviewer`); the token is expected to carry these. */
export const SUPPORT_ADMIN_ROLE = "support_admin";
export const COMPLIANCE_REVIEWER_ROLE = "compliance_reviewer";

/** The largest request body read (T-BFF-04). */
export const MAX_BODY_BYTES = 4096;

export interface RateLimit {
  maxCalls: number;
  windowSeconds: number;
}

export interface ElevationRouteDependencies extends ElevationDependencies {
  authenticator: CallerAuthenticator;
  port: PrivilegedAccessPort;
  settings: SubmitSettings & { elevationRetentionYears: number };
  /** Per caller. Defaults to 60 calls a minute. */
  rateLimit?: RateLimit;
  /** How long a reply is kept for a repeated Idempotency-Key. Defaults to 24 hours (ASSUMPTION: no approved source sets it). */
  idempotencyWindowSeconds?: number;
}

const DEFAULT_RATE_LIMIT: RateLimit = { maxCalls: 60, windowSeconds: 60 };
const DEFAULT_IDEMPOTENCY_WINDOW_SECONDS = 24 * 60 * 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9-]{8,128}$/;
const BODY_FIELDS = ["role", "reason", "minutes"];
const REPORT_QUERY = ["from", "to", "pageSize", "pageToken"];

const ELEVATION_REQUESTS = "/v1/elevation-requests";
const ONE_REQUEST = /^\/v1\/elevation-requests\/([^/]+)$/;
const END_REQUEST = /^\/v1\/elevation-requests\/([^/]+)\/end$/;
const ACCESS_REPORT = "/v1/security/access-report";

// Held in a constant because the secret scan reads any quoted text after a name ending in "token" as a credential.
const BAD_PAGE_TOKEN_PROBLEM = "pageToken is not one this report issued";

/** What the report refusals say; none names a value. */
const REPORT_PROBLEMS: Record<InvalidReport, string> = {
  not_a_date: "from and to must be dates and times",
  from_after_to: "from must not be after to",
  outside_retention: "The period starts before the retention period",
  bad_page_size: "pageSize must be a whole number from 1 to 200",
  bad_page_token: BAD_PAGE_TOKEN_PROBLEM,
};

type Handler = (call: Call) => Promise<void>;

interface Call {
  request: IncomingMessage;
  response: ServerResponse;
  url: URL;
  correlationId: string;
  caller: Caller;
}

/** A reply the caller has been given, kept so a repeated Idempotency-Key gets the same answer. */
interface StoredReply {
  status: number;
  body: unknown;
  /** The body the key was first used with, so a different body under the same key can be refused. */
  requestBody: string;
  storedAt: number;
}

export function createElevationRoutes(
  deps: ElevationRouteDependencies,
): (request: IncomingMessage, response: ServerResponse) => Promise<boolean> {
  const limit = deps.rateLimit ?? DEFAULT_RATE_LIMIT;
  const windows = new Map<string, { startedAt: number; calls: number }>();
  const replies = new Map<string, StoredReply>();
  const idempotencyWindowMilliseconds = (deps.idempotencyWindowSeconds ?? DEFAULT_IDEMPOTENCY_WINDOW_SECONDS) * 1000;

  /** Drops what is older than its window, so the two maps hold only what can still matter and do not grow for ever. */
  function dropExpired(): void {
    const now = deps.clock.now().getTime();
    for (const [directoryId, window] of windows) {
      if (now - window.startedAt >= limit.windowSeconds * 1000) windows.delete(directoryId);
    }
    for (const [replayKey, reply] of replies) {
      if (now - reply.storedAt >= idempotencyWindowMilliseconds) replies.delete(replayKey);
    }
  }

  function send(response: ServerResponse, status: number, body: unknown, contentType = "application/json", headers: Record<string, string> = {}): void {
    response.statusCode = status;
    response.setHeader("content-type", contentType);
    for (const [name, value] of Object.entries(headers)) response.setHeader(name, value);
    response.end(JSON.stringify(body));
  }

  function problem(call: Pick<Call, "response" | "correlationId">, status: number, kind: string, title: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}): void {
    send(call.response, status, { type: `urn:srih:problem:${kind}`, title, status, correlationId: call.correlationId, ...extra }, "application/problem+json", headers);
  }

  /** Returns the wait in seconds when this caller is over the limit, otherwise counts the call. */
  function secondsToWait(directoryId: string): number | undefined {
    const now = deps.clock.now().getTime();
    const window = windows.get(directoryId);
    if (!window || now - window.startedAt >= limit.windowSeconds * 1000) {
      windows.set(directoryId, { startedAt: now, calls: 1 });
      return undefined;
    }
    if (window.calls < limit.maxCalls) {
      window.calls += 1;
      return undefined;
    }
    return Math.max(1, Math.ceil((window.startedAt + limit.windowSeconds * 1000 - now) / 1000));
  }

  /** Every refusal at this door is logged with the door and the request id, so the probe can match it (P-17). */
  async function logRefusal(call: Call, recordId: string, detail: string): Promise<void> {
    await enqueueSecurityEvent(deps.outbox, deps.clock, `bff-refusal:${deps.newId()}`, {
      time: deps.clock.now().toISOString(),
      source: "srih-hub",
      type: "access.denied",
      user: call.caller.directoryId,
      scope: "hub",
      sensitivity: "general",
      record: { table: ELEVATION_TABLE, id: recordId },
      result: "denied",
      detail: `${detail}door=bff;requestId=${call.correlationId}`,
    });
  }

  async function viewOf(requestId: string) {
    const request = await deps.store.readRequest(requestId);
    return request && deriveElevationView(request, await deps.store.readSteps(requestId), deps.clock.now());
  }

  /** Reads the body up to the limit. `too_large` and `not_json` are answered by the caller of this. */
  async function readBody(request: IncomingMessage): Promise<{ value: unknown } | "too_large" | "not_json"> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request) {
      size += (chunk as Buffer).length;
      if (size > MAX_BODY_BYTES) {
        request.resume();
        return "too_large";
      }
      chunks.push(chunk as Buffer);
    }
    try {
      return { value: JSON.parse(Buffer.concat(chunks).toString("utf8")) };
    } catch {
      return "not_json";
    }
  }

  const submit: Handler = async (call) => {
    if (!call.caller.roles.includes(SUPPORT_ADMIN_ROLE)) {
      await logRefusal(call, call.correlationId, "");
      return problem(call, 403, "forbidden", "Only a UST support administrator may request an elevation");
    }
    const key = call.request.headers["idempotency-key"];
    if (typeof key !== "string" || !IDEMPOTENCY_KEY.test(key)) return problem(call, 400, "bad_request", "Idempotency-Key is missing or malformed");

    const body = await readBody(call.request);
    if (body === "too_large") return problem(call, 413, "too_large", "The body is over 4 KB");
    if (body === "not_json") return problem(call, 400, "bad_request", "The body is not JSON");
    const fields = body.value;
    if (typeof fields !== "object" || fields === null || Array.isArray(fields) || Object.keys(fields).some((name) => !BODY_FIELDS.includes(name))) {
      return problem(call, 400, "bad_request", "The body holds a property the contract does not declare");
    }

    const replayKey = `${call.caller.directoryId}:${key}`;
    // The body as the three declared fields in a fixed order, so the same request written in another key order is the same.
    const requestBody = JSON.stringify(BODY_FIELDS.map((name) => (fields as Record<string, unknown>)[name]));
    const earlier = replies.get(replayKey);
    if (earlier && earlier.requestBody !== requestBody) {
      return problem(call, 409, "idempotency_key_reused", "This Idempotency-Key was used with a different body");
    }
    if (earlier) return send(call.response, earlier.status, earlier.body, earlier.status < 400 ? "application/json" : "application/problem+json");

    const outcome = await submitElevationRequest(deps, deps.settings, deps.port, call.caller.directoryId, fields);
    if (outcome.kind === "invalid") return problem(call, 400, "bad_request", `${outcome.field} is missing or malformed`, { missingField: outcome.field });

    let status: number;
    let reply: unknown;
    let contentType = "application/problem+json";
    if (outcome.kind === "accepted") {
      status = 201;
      reply = await viewOf(outcome.requestId);
      contentType = "application/json";
    } else if (outcome.kind === "refused") {
      status = 422;
      reply = {
        type: "urn:srih:problem:refused_at_submission",
        title: outcome.refusalCode === "over_maximum" ? "The duration is over the maximum" : "The role is not on the list",
        status,
        correlationId: call.correlationId,
        refusalCode: outcome.refusalCode,
        ...(outcome.maximumMinutes === undefined ? {} : { maximumMinutes: outcome.maximumMinutes }),
      };
    } else {
      status = 503;
      reply = { type: "urn:srih:problem:tool_unavailable", title: "The privileged access tool could not be reached; try again", status, correlationId: call.correlationId };
    }
    replies.set(replayKey, { status, body: reply, requestBody, storedAt: deps.clock.now().getTime() });
    send(call.response, status, reply, contentType);
  };

  const readOne = (requestId: string): Handler => async (call) => {
    if (!UUID.test(requestId)) return problem(call, 400, "bad_request", "requestId is not a UUID");
    const view = await viewOf(requestId);
    const mayRead = view && (view.requesterId === call.caller.directoryId || call.caller.roles.includes(COMPLIANCE_REVIEWER_ROLE));
    // The same answer for "none" and "not yours", so a caller learns nothing about requests they may not see.
    // Only the second is a refusal, so only it is logged (FR-010); the reply does not change.
    if (view && !mayRead) await logRefusal(call, requestId, "");
    if (!view || !mayRead) return problem(call, 404, "not_found", "No such request");
    send(call.response, 200, view);
  };

  const refuseChange = (requestId: string): Handler => async (call) => {
    await logRefusal(call, UUID.test(requestId) ? requestId : call.correlationId, "action=modify_elevation_record;");
    problem(call, 405, "not_allowed", "Elevation records cannot be changed or deleted", {}, { Allow: "GET" });
  };

  const endEarly = (requestId: string): Handler => async (call) => {
    if (!UUID.test(requestId)) return problem(call, 400, "bad_request", "requestId is not a UUID");
    const outcome = await endElevationEarly(deps, deps.port, requestId, call.caller.directoryId);
    if (outcome.kind === "not_found") {
      // "Not found" also covers another caller's elevation; that one is a refusal and is logged (FR-010). The reply is the same.
      if (await deps.store.readRequest(requestId)) await logRefusal(call, requestId, "");
      return problem(call, 404, "not_found", "No such request");
    }
    if (outcome.kind === "not_active") return problem(call, 409, "not_active", "The elevation is not active");
    send(call.response, 200, await viewOf(requestId));
  };

  const accessReport: Handler = async (call) => {
    if (!call.caller.roles.includes(COMPLIANCE_REVIEWER_ROLE)) {
      await logRefusal(call, call.correlationId, "");
      return problem(call, 403, "forbidden", "Only a compliance reviewer may read the access report");
    }
    const { searchParams } = call.url;
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const size = searchParams.get("pageSize");
    const unknown = [...searchParams.keys()].find((name) => !REPORT_QUERY.includes(name));
    if (unknown !== undefined || from === null || to === null) return problem(call, 400, "bad_request", "The query is missing from or to, or holds a value the contract does not declare");

    const result = await getAccessReport(
      deps.store,
      {
        from,
        to,
        ...(size === null ? {} : { pageSize: /^\d+$/.test(size) ? Number(size) : NaN }),
        ...(searchParams.get("pageToken") === null ? {} : { "pageToken": searchParams.get("pageToken") as string }),
      },
      { retentionYears: deps.settings.elevationRetentionYears, now: deps.clock.now() },
    );
    if (result.kind === "invalid") return problem(call, 400, "bad_request", REPORT_PROBLEMS[result.reason]);
    send(call.response, 200, { from: result.from, to: result.to, entries: result.entries, ...(result.nextPageToken ? { "nextPageToken": result.nextPageToken } : {}) });
  };

  /** The handler for this method and path, or the methods the path does allow. */
  function route(method: string, path: string): Handler | string[] {
    if (path === ELEVATION_REQUESTS) return method === "POST" ? submit : ["POST"];
    if (path === ACCESS_REPORT) return method === "GET" ? accessReport : ["GET"];
    const end = END_REQUEST.exec(path);
    if (end) return method === "POST" ? endEarly(end[1]) : ["POST"];
    const one = ONE_REQUEST.exec(path)!;
    if (method === "GET") return readOne(one[1]);
    return ["PUT", "PATCH", "DELETE"].includes(method) ? refuseChange(one[1]) : ["GET"];
  }

  const isOurs = (path: string) => path === ELEVATION_REQUESTS || path === ACCESS_REPORT || ONE_REQUEST.test(path) || END_REQUEST.test(path);

  return async (request, response) => {
    const url = new URL(request.url ?? "/", "http://hub.invalid");
    if (!isOurs(url.pathname)) return false;

    const sent = request.headers["x-correlation-id"];
    const correlationId = typeof sent === "string" && UUID.test(sent) ? sent.toLowerCase() : deps.newId();

    const header = request.headers.authorization;
    const bearer = typeof header === "string" && header.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
    const caller = await deps.authenticator.authenticate(bearer);
    if (!caller) {
      problem({ response, correlationId }, 401, "unauthenticated", "Sign in again");
      return true;
    }

    dropExpired();
    const wait = secondsToWait(caller.directoryId);
    if (wait !== undefined) {
      problem({ response, correlationId }, 429, "throttled", "Too many calls; wait and try again", { retryAfterSeconds: wait }, { "Retry-After": String(wait) });
      return true;
    }

    const handler = route(request.method ?? "GET", url.pathname);
    if (Array.isArray(handler)) {
      problem({ response, correlationId }, 405, "not_allowed", "This method is not allowed here", {}, { Allow: handler.join(", ") });
      return true;
    }
    await handler({ request, response, url, correlationId, caller });
    return true;
  };
}
