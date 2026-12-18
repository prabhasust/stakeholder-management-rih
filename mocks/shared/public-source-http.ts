// What the two public-source mocks (the feeds mock SYS-013 and the portal mock SYS-023, F-037) have in common:
// the reply shape, the problem reply, the per-run request log and the request names the log keeps.
// F-002's shared log keeps no persona, path or status and only 100 entries, so these mocks keep their own (SIM-MCK-10,
// SIM-MCK-12, SIM-MCK-15). The log holds names only, never a value.
import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from "node:http";
import { BodyTooLargeError, InvalidJsonError, readBearer, readJsonBody } from "./http-helpers";
import { FEEDS_SERVICE_PERSONA_ID, findSeededUser, PORTAL_SERVICE_PERSONA_ID } from "./persona";
import { resolveRequestIdentifier } from "./request-log";

export const TEST_PERSONA_ID = "MOCK-TEST-PERSONA";

export interface SourceReply {
  status: number;
  /** A JSON value. A reply with no body (204) leaves it out. */
  body?: unknown;
  headers?: Record<string, string>;
  /** Problem replies use `application/problem+json`; every other reply is `application/json`. */
  contentType?: string;
}

/** A 4xx or 5xx reply in the contract's Problem format. `type` is a short snake_case code. */
export function problemReply(status: number, type: string, title: string, requestIdentifier: string, headers?: Record<string, string>): SourceReply {
  return { status, contentType: "application/problem+json", headers, body: { type, title, status, requestIdentifier } };
}

export type LogOrigin = "service_identity" | "seeded_user" | "scenario_engine" | "test_persona" | "other_persona" | "unauthenticated";

export interface SourceLogEntry {
  sequence: number;
  requestIdentifier: string;
  method: string;
  /** The path without its query. An engine event is `intake:` and its type. */
  path: string;
  parameterNames: string[];
  headerNames: string[];
  bodyFieldNames: string[];
  /** The persona of the accepted token; `none` when there was none. */
  persona: string;
  status: number;
  origin: LogOrigin;
}

/** Who made the request, as the log says it (never a value from the request). */
export function originOfPersona(personaId: string | undefined): LogOrigin {
  if (personaId === undefined) return "unauthenticated";
  if (personaId === FEEDS_SERVICE_PERSONA_ID || personaId === PORTAL_SERVICE_PERSONA_ID) return "service_identity";
  if (personaId === TEST_PERSONA_ID) return "test_persona";
  return findSeededUser(personaId) ? "seeded_user" : "other_persona";
}

/** One run's entries, with no limit. It lives in the run's state, so a reset empties it. */
export class SourceRequestLog {
  private readonly entries: SourceLogEntry[] = [];

  public record(entry: Omit<SourceLogEntry, "sequence">): void {
    this.entries.push({ ...entry, sequence: this.entries.length + 1 });
  }

  /** Copies, so a caller cannot change the log. */
  public list(): SourceLogEntry[] {
    return this.entries.map((entry) => ({
      ...entry, parameterNames: [...entry.parameterNames], headerNames: [...entry.headerNames], bodyFieldNames: [...entry.bodyFieldNames],
    }));
  }
}

/** A request as the handlers see it. Nothing here is interpreted as an instruction (PF-09). */
export interface SourceRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  headers: IncomingHttpHeaders;
  /** The JSON object body; `{}` when there is none. */
  body: Record<string, unknown>;
  /** Set when the body was over the size limit or was not a JSON object. */
  bodyProblem?: "too_large" | "not_json";
  /** The caller's `x-request-id` when it is a UUID v4, otherwise one made here (for the log and the problem reply). */
  requestIdentifier: string;
  /** True when the caller sent a valid UUID v4 `x-request-id`. */
  requestIdentifierSent: boolean;
  token: string | undefined;
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** True for a UUID v4, the form the contracts give `x-request-id` and `Idempotency-Key`. */
export const isUuidV4 = (value: unknown): boolean => typeof value === "string" && UUID_V4.test(value);

export async function receiveRequest(request: IncomingMessage, maxBodyBytes: number): Promise<SourceRequest> {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");
  let body: Record<string, unknown> = {};
  let bodyProblem: SourceRequest["bodyProblem"];
  try {
    body = await readJsonBody(request, maxBodyBytes);
  } catch (error) {
    if (error instanceof BodyTooLargeError) bodyProblem = "too_large";
    else if (error instanceof InvalidJsonError) bodyProblem = "not_json";
    else throw error;
  }
  const sent = request.headers["x-request-id"];
  return {
    method: request.method ?? "GET",
    path: url.pathname,
    query: url.searchParams,
    headers: request.headers,
    body,
    bodyProblem,
    requestIdentifier: resolveRequestIdentifier(sent),
    requestIdentifierSent: isUuidV4(sent),
    token: readBearer(request),
  };
}

/** The names the log keeps for a request: every query parameter, header and top-level body field, declared or not. */
export function namesOf(request: SourceRequest): Pick<SourceLogEntry, "parameterNames" | "headerNames" | "bodyFieldNames"> {
  return {
    parameterNames: [...new Set(request.query.keys())],
    headerNames: Object.keys(request.headers),
    bodyFieldNames: Object.keys(request.body),
  };
}

export function sendSourceReply(response: ServerResponse, reply: SourceReply): void {
  response.statusCode = reply.status;
  response.setHeader("x-simulated-data", "SIMULATED DATA");
  for (const [name, value] of Object.entries(reply.headers ?? {})) response.setHeader(name, value);
  if (reply.body === undefined) {
    response.end();
    return;
  }
  response.setHeader("content-type", reply.contentType ?? "application/json");
  response.end(JSON.stringify(reply.body));
}
