// The routes of the security monitoring mock (contracts/security-monitoring-mock.openapi.yaml).
// The mock server has already checked the run and the mock token before a handler here is called.
// Faults act on receiving events; the list routes answer 429 when throttled; status, received fields and reset
// are test controls and are never faulted (contract description).
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { BackendRouteContext, BackendRouteHandler } from "../shared/backend-router";
import { getFaultBehavior } from "../shared/fault-modes";
import type { MockRun, MockRunManager } from "../shared/run-manager";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import type { ContractChecks } from "./contract-checks";
import type { MonitoringState } from "./state";

const MOCK_VERSION = "1.0.0";
const COPIES_INTERFACE = "SIM 5.2, Integration Simulation Specification v1.5";
/** Only the hub service persona may send events; the other seeded persona is refused (mock-specifications.md section 2). */
const HUB_SERVICE_PERSONA = "MOCK-TEST-PERSONA";
const MAX_BATCH_SIZE = 100;
const MAX_BODY_BYTES = 1024 * 1024;
const DEFAULT_PAGE_SIZE = 100;
const THROTTLED_RETRY_AFTER_SECONDS = 30;
const REQUEST_IDENTIFIER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIST_EVENTS_QUERY = ["type", "user", "from", "to", "pageSize", "pageToken"];
const LIST_ALERTS_QUERY = ["pageSize", "pageToken"];

export interface RouteDependencies {
  runs: MockRunManager;
  stateFor(runId: string): MonitoringState;
  checks: ContractChecks;
}

type ProblemType = "unauthorised" | "forbidden" | "not_found" | "throttled" | "unavailable" | "bad_data" | "bad_request";

interface Call {
  request: IncomingMessage;
  response: ServerResponse;
  run: MockRun;
  state: MonitoringState;
  checks: ContractChecks;
  url: URL;
  requestIdentifier: string;
}

function sendJson(response: ServerResponse, status: number, body: unknown, contentType = "application/json"): void {
  response.statusCode = status;
  response.setHeader("content-type", contentType);
  response.end(JSON.stringify(body));
}

function sendProblem(response: ServerResponse, status: number, type: ProblemType, title: string, retryAfterSeconds?: number): void {
  if (retryAfterSeconds !== undefined) response.setHeader("Retry-After", String(retryAfterSeconds));
  const body = retryAfterSeconds === undefined ? { type, title, status } : { type, title, status, retryAfterSeconds };
  sendJson(response, status, body, "application/problem+json");
}

async function readJsonBody(request: IncomingMessage): Promise<{ value: unknown } | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for await (const chunk of request) {
      size += (chunk as Buffer).length;
      if (size > MAX_BODY_BYTES) return undefined;
      chunks.push(chunk as Buffer);
    }
    return { value: JSON.parse(Buffer.concat(chunks).toString("utf8")) };
  } catch {
    // Unreadable JSON, or a caller that hung up part-way: either way there is no body to use.
    return undefined;
  }
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/**
 * A page of `items` and the marker for the next page (the contract's `nextPageToken`). The marker is the position,
 * and only one this mock issued is accepted back: `startAfter` is the marker a caller sent, or null for the first page.
 */
function pageOf<T>(items: T[], pageSize: number, startAfter: string | null): { page: T[]; nextPage?: string } | undefined {
  const start = startAfter === null ? 0 : Number(startAfter.replace(/^offset-/, ""));
  if (startAfter !== null && (!/^offset-\d+$/.test(startAfter) || start > items.length)) return undefined;
  const page = items.slice(start, start + pageSize);
  const nextStart = start + page.length;
  return nextStart < items.length ? { page, nextPage: `offset-${nextStart}` } : { page };
}

export function createRouteHandler(dependencies: RouteDependencies): BackendRouteHandler {
  const { runs, stateFor, checks } = dependencies;

  return async (request: IncomingMessage, response: ServerResponse, context: BackendRouteContext): Promise<void> => {
    const run = runs.getRun(context.runId);
    if (!run) {
      sendProblem(response, 404, "not_found", "No such run");
      return;
    }
    const sentIdentifier = request.headers["client-request-id"];
    const call: Call = {
      request,
      response,
      run,
      state: stateFor(context.runId),
      checks,
      url: new URL(request.url ?? "/", "http://127.0.0.1"),
      requestIdentifier: typeof sentIdentifier === "string" && REQUEST_IDENTIFIER.test(sentIdentifier)
        ? sentIdentifier.toLowerCase()
        : randomUUID(),
    };
    // `subPath` is what follows the `/siem` mount prefix.
    const route = `${request.method} ${context.subPath}`;

    try {
      if (route === "POST /events") await receiveEvents(call, runs);
      else if (route === "GET /events") listEvents(call, runs);
      else if (route === "GET /alerts") listAlerts(call, runs);
      else if (route === "POST /reset") reset(call, runs);
      else if (route === "GET /status") showStatus(call, runs);
      else if (route === "GET /received-fields") listReceivedFields(call, runs);
      else {
        sendProblem(response, 404, "not_found", "No such route");
        logCall(call, runs, "not_found");
      }
    } catch {
      // A defect in the mock must not leave the caller waiting; the reply says nothing of the cause.
      if (!response.headersSent) sendProblem(response, 500, "unavailable", "The monitoring mock failed");
      logCall(call, runs, "mock_error");
    }
  };
}

/** Payload-free request log with the caller's request identifier (SIM-MCK-12). */
function logCall(call: Call, runs: MockRunManager, outcome: string, fieldNames: string[] = []): void {
  runs.recordRequest(call.run.runId, {
    requestIdentifier: call.requestIdentifier,
    fieldNames,
    dataClasses: ["security"],
    outcome,
  });
}

/** Answers for the fault modes that stop the call; returns true when it has answered. */
function answeredByFault(call: Call, runs: MockRunManager): boolean {
  const fault = getFaultBehavior(call.run.faultMode);
  if (fault.status === "unavailable") sendProblem(call.response, 503, "unavailable", "The monitoring mock is down");
  else if (fault.status === "throttled") {
    sendProblem(call.response, 429, "throttled", "Too many requests", THROTTLED_RETRY_AFTER_SECONDS);
  } else if (fault.status === "bad_data") sendProblem(call.response, 502, "bad_data", "Bad data on purpose");
  else return false;
  logCall(call, runs, call.run.faultMode);
  return true;
}

function refusedBecauseThrottled(call: Call, runs: MockRunManager): boolean {
  if (call.run.faultMode !== "throttled") return false;
  sendProblem(call.response, 429, "throttled", "Too many requests", THROTTLED_RETRY_AFTER_SECONDS);
  logCall(call, runs, "throttled");
  return true;
}

function refuseRequest(call: Call, runs: MockRunManager, title: string): void {
  sendProblem(call.response, 400, "bad_request", title.slice(0, 120));
  logCall(call, runs, "refused");
}

async function receiveEvents(call: Call, runs: MockRunManager): Promise<void> {
  if (answeredByFault(call, runs)) return;
  const fault = getFaultBehavior(call.run.faultMode);
  // The body is read before any wait, while the caller is still connected.
  const body = await readJsonBody(call.request);
  // Slow mode: the work is still done after the wait, so a caller that gave up cannot tell whether it was stored.
  if (fault.delayMilliseconds > 0) await sleep(fault.delayMilliseconds);

  if (call.run.personaId !== HUB_SERVICE_PERSONA) {
    sendProblem(call.response, 403, "forbidden", "This persona may not send events");
    logCall(call, runs, "forbidden");
    return;
  }
  const key = call.request.headers["idempotency-key"];
  if (key !== undefined && (typeof key !== "string" || call.checks.refusalOfParameter("/siem/events", "post", "Idempotency-Key", key))) {
    refuseRequest(call, runs, "The Idempotency-Key does not match the contract");
    return;
  }
  if (!body) {
    refuseRequest(call, runs, "The body is not readable JSON");
    return;
  }

  call.state.noteFields(body.value);
  const events = Array.isArray(body.value) ? body.value : [body.value];
  if (events.length < 1 || events.length > MAX_BATCH_SIZE) {
    refuseRequest(call, runs, `A call carries 1 to ${MAX_BATCH_SIZE} events`);
    return;
  }
  for (const [position, event] of events.entries()) {
    const refusal = call.checks.refusalOfEvent(event);
    if (refusal) {
      // Nothing is stored when any event in the call is refused.
      refuseRequest(call, runs, `Event ${position} refused: ${refusal}`);
      return;
    }
  }

  call.state.receive(events as SecurityEvent[], key, call.run.time.now());
  // Duplicate mode: the acknowledgement counts each event twice; each is still stored once.
  sendJson(call.response, 202, { accepted: events.length * (fault.duplicate ? 2 : 1) });
  logCall(call, runs, "received", ["events"]);
}

/** The parameters of a list route, or undefined after answering 400 for one that is not declared or not valid. */
function readListQuery(call: Call, runs: MockRunManager, path: string, allowed: string[]): URLSearchParams | undefined {
  const query = call.url.searchParams;
  for (const name of query.keys()) {
    if (!allowed.includes(name)) {
      refuseRequest(call, runs, `The query has a parameter the contract does not declare: ${name.slice(0, 32)}`);
      return undefined;
    }
  }
  for (const [name, value] of query.entries()) {
    const refusal = call.checks.refusalOfParameter(path, "get", name, value);
    if (refusal) {
      refuseRequest(call, runs, refusal);
      return undefined;
    }
  }
  return query;
}

/** A list route is refused with 503 while the mock is down, as the contract declares for both (feedback pr-1, item 7). */
function refusedBecauseDown(call: Call, runs: MockRunManager): boolean {
  if (getFaultBehavior(call.run.faultMode).status !== "unavailable") return false;
  sendProblem(call.response, 503, "unavailable", "The monitoring mock is down");
  logCall(call, runs, call.run.faultMode);
  return true;
}

function listEvents(call: Call, runs: MockRunManager): void {
  if (refusedBecauseDown(call, runs) || refusedBecauseThrottled(call, runs)) return;
  const query = readListQuery(call, runs, "/siem/events", LIST_EVENTS_QUERY);
  if (!query) return;

  const from = query.get("from");
  const to = query.get("to");
  const matching = call.state.listEvents({
    type: query.get("type") ?? undefined,
    user: query.get("user") ?? undefined,
    from: from === null ? undefined : Date.parse(from),
    to: to === null ? undefined : Date.parse(to),
  });
  const paged = pageOf(matching, Number(query.get("pageSize") ?? DEFAULT_PAGE_SIZE), query.get("pageToken"));
  if (!paged) {
    refuseRequest(call, runs, "The pageToken was not issued by this mock");
    return;
  }
  sendJson(call.response, 200, { events: paged.page, ...(paged.nextPage ? { "nextPageToken": paged.nextPage } : {}) });
  logCall(call, runs, "listed");
}

function listAlerts(call: Call, runs: MockRunManager): void {
  if (refusedBecauseDown(call, runs) || refusedBecauseThrottled(call, runs)) return;
  const query = readListQuery(call, runs, "/siem/alerts", LIST_ALERTS_QUERY);
  if (!query) return;

  const paged = pageOf(call.state.listAlerts(), Number(query.get("pageSize") ?? DEFAULT_PAGE_SIZE), query.get("pageToken"));
  if (!paged) {
    refuseRequest(call, runs, "The pageToken was not issued by this mock");
    return;
  }
  sendJson(call.response, 200, { alerts: paged.page, ...(paged.nextPage ? { "nextPageToken": paged.nextPage } : {}) });
  logCall(call, runs, "listed");
}

function reset(call: Call, runs: MockRunManager): void {
  call.state.reset();
  call.response.statusCode = 204;
  call.response.end();
  logCall(call, runs, "reset");
}

function showStatus(call: Call, runs: MockRunManager): void {
  sendJson(call.response, 200, {
    mock: "sys-011",
    mockVersion: MOCK_VERSION,
    copiesInterface: COPIES_INTERFACE,
    eventCount: call.state.eventCount(),
    faultMode: call.run.faultMode,
    alerts: call.state.latestAlerts(),
    elevations: call.state.latestElevations(),
  });
  logCall(call, runs, "status");
}

function listReceivedFields(call: Call, runs: MockRunManager): void {
  sendJson(call.response, 200, { fields: call.state.listReceivedFields() });
  logCall(call, runs, "read");
}
