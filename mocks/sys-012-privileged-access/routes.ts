// The routes of the privileged access mock (contracts/privileged-access-mock.openapi.yaml).
// The mock server has already checked the run and the mock token before a handler here is called.
// Faults act on the operations the hub calls (create, read, list, list attempts, end). The test controls
// (approve, deny, reset, fault, groups, status, received fields) are never faulted (contract description).
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { BackendRouteContext, BackendRouteHandler } from "../shared/backend-router";
import type { ContractChecks } from "../shared/contract-checks";
import { getFaultBehavior } from "../shared/fault-modes";
import { readJsonBody, sendJson, sendNoContent, sendProblem, sentRequestIdentifier, sleep } from "../shared/route-helpers";
import type { MockRun, MockRunManager, RunClock } from "../shared/run-manager";
import type { Attempt, PamState, StoredRequest } from "./state";

const MOCK_VERSION = "1.0.0";
const COPIES_INTERFACE = "SIM 5.3, Integration Simulation Specification v1.5";
const DEFAULT_PAGE_SIZE = 100;
const THROTTLED_RETRY_AFTER_SECONDS = 30;
const LIST_QUERY = ["cursor", "pageSize", "pageToken"];
const CONTRACT_PATHS = {
  create: "/pam/requests",
  list: "/pam/requests",
  attempts: "/pam/approval-attempts",
  approve: "/pam/requests/{id}/approve",
  deny: "/pam/requests/{id}/deny",
  end: "/pam/requests/{id}/end",
  groups: "/pam/groups",
  fault: "/pam/fault",
} as const;

export interface RouteDependencies {
  runs: MockRunManager;
  stateFor(runId: string): PamState;
  checks: ContractChecks;
  /** The time the scenario runs on. Absent: each run's own clock. */
  clock?: RunClock;
}

interface Call {
  request: IncomingMessage;
  response: ServerResponse;
  run: MockRun;
  /** What the tool stamps and expires by: lapse at S + M, approval time, the end of an elevation. */
  clock: RunClock;
  state: PamState;
  checks: ContractChecks;
  url: URL;
  requestIdentifier: string;
  runs: MockRunManager;
}

/** A request as the contract's `ToolRequest` shows it. The reason is held and never shown. */
function toWire(request: StoredRequest): Record<string, unknown> {
  return {
    id: request.id,
    user: request.user,
    role: request.role,
    minutes: request.minutes,
    submittedAt: request.submittedAt.toISOString(),
    state: request.state,
    ...(request.approverId === undefined ? {} : { approverId: request.approverId }),
    ...(request.approverGroups === undefined ? {} : { approverGroups: request.approverGroups }),
    ...(request.decidedAt === undefined ? {} : { decidedAt: request.decidedAt.toISOString() }),
    removal: request.removal,
  };
}

function attemptToWire(attempt: Attempt): Record<string, unknown> {
  return {
    attemptId: attempt.attemptId,
    requestId: attempt.requestId,
    approverId: attempt.approverId,
    at: attempt.at.toISOString(),
    accepted: attempt.accepted,
    ...(attempt.refusal === undefined ? {} : { refusal: attempt.refusal }),
  };
}

export function createRouteHandler(dependencies: RouteDependencies): BackendRouteHandler {
  const { runs, stateFor, checks, clock } = dependencies;

  return async (request: IncomingMessage, response: ServerResponse, context: BackendRouteContext): Promise<void> => {
    const run = runs.getRun(context.runId);
    if (!run) {
      sendProblem(response, 404, "not_found", "No such run");
      return;
    }
    const call: Call = {
      request,
      response,
      run,
      clock: clock ?? run.clock,
      state: stateFor(context.runId),
      checks,
      runs,
      url: new URL(request.url ?? "/", "http://127.0.0.1"),
      requestIdentifier: sentRequestIdentifier(request) ?? randomUUID(),
    };
    // Time passes at the run's clock before any route reads the state.
    call.state.advance(call.clock.now());
    // `subPath` is what follows the `/pam` mount prefix.
    const route = `${request.method} ${context.subPath}`;
    const requestPath = /^(POST|GET) \/requests\/([^/]+)(\/approve|\/deny|\/end)?$/.exec(route);

    try {
      if (route === "POST /requests") await createRequest(call);
      else if (route === "GET /requests") await listRequests(call);
      else if (route === "GET /approval-attempts") await listAttempts(call);
      else if (route === "POST /reset") reset(call);
      else if (route === "PUT /fault") await setFault(call);
      else if (route === "PUT /groups") await setGroups(call);
      else if (route === "GET /status") showStatus(call);
      else if (route === "GET /received-fields") sendJson(response, 200, { fields: call.state.listReceivedFields() }, "application/json");
      else if (requestPath) await onOneRequest(call, requestPath[2], requestPath[3]?.slice(1));
      else sendProblem(response, 404, "not_found", "No such route");
    } catch {
      // A defect in the mock must not leave the caller waiting; the reply says nothing of the cause.
      if (!response.headersSent) sendProblem(response, 500, "unavailable", "The privileged access mock failed");
      log(call, "mock_error");
    }
  };
}

/** Payload-free request log with the caller's request identifier (SIM-MCK-12). */
function log(call: Call, outcome: string, fieldNames: string[] = []): void {
  call.runs.recordRequest(call.run.runId, { requestIdentifier: call.requestIdentifier, fieldNames, dataClasses: ["security"], outcome });
}

/** Answers for a fault that stops the call; returns true when it has answered. */
function answeredByFault(call: Call): boolean {
  const fault = getFaultBehavior(call.run.faultMode);
  if (fault.status === "unavailable") sendProblem(call.response, 503, "unavailable", "The privileged access mock is down");
  else if (fault.status === "throttled") sendProblem(call.response, 429, "throttled", "Too many requests", THROTTLED_RETRY_AFTER_SECONDS);
  else if (fault.status === "bad_data") sendProblem(call.response, 502, "bad_data", "Bad data on purpose");
  else return false;
  log(call, call.run.faultMode);
  return true;
}

function refuse(call: Call, title: string): void {
  sendProblem(call.response, 400, "bad_request", title);
  log(call, "refused");
}

/** The idempotency key of the call, `null` when the header is declared but wrong (already answered 400), undefined when absent. */
function idempotencyKeyOf(call: Call, path: string, method: string): string | null | undefined {
  const key = call.request.headers["idempotency-key"];
  if (key === undefined) return undefined;
  if (typeof key !== "string" || call.checks.refusalOfParameter(path, method, "Idempotency-Key", key)) {
    refuse(call, "The Idempotency-Key does not match the contract");
    return null;
  }
  return key;
}

/** A body that matches the operation's schema, or undefined after answering 400. */
async function bodyFor(call: Call, path: string, method: string): Promise<unknown | undefined> {
  const body = await readJsonBody(call.request);
  if (!body) {
    refuse(call, "The body is not readable JSON");
    return undefined;
  }
  call.state.noteFields(body.value);
  const refusal = call.checks.refusalOfBody(path, method, body.value);
  if (refusal) {
    refuse(call, refusal);
    return undefined;
  }
  return body.value;
}

async function createRequest(call: Call): Promise<void> {
  if (answeredByFault(call)) return;
  // The body is read before any wait, while the caller is still connected.
  const bodyRead = readJsonBody(call.request);
  const fault = getFaultBehavior(call.run.faultMode);
  if (fault.delayMilliseconds > 0) await sleep(fault.delayMilliseconds);
  const body = await bodyRead;

  const key = idempotencyKeyOf(call, CONTRACT_PATHS.create, "post");
  if (key === null) return;
  if (!body) return refuse(call, "The body is not readable JSON");
  call.state.noteFields(body.value);
  const refusal = call.checks.refusalOfSchema("CreateRequest", body.value);
  if (refusal) return refuse(call, refusal);

  const { user, role, reason, minutes } = body.value as { user: string; role: string; reason: string; minutes: number };
  const created = call.state.create({ user, role, reason, minutes }, key, call.clock.now());
  sendJson(call.response, 201, toWire(created));
  log(call, "created", ["user", "role", "reason", "minutes"]);
}

/** `action` is what follows the id (`approve`, `deny`, `end`), or undefined for a read of the request itself. */
async function onOneRequest(call: Call, id: string, action: string | undefined): Promise<void> {
  const method = call.request.method;
  const isRead = method === "GET" && action === undefined;
  const isAction = method === "POST" && (action === "approve" || action === "deny" || action === "end");
  if (!isRead && !isAction) {
    sendProblem(call.response, 404, "not_found", "No such route");
    return log(call, "not_found");
  }
  // Only the operations the hub calls are faulted; approve and deny are the approver's, in the tool.
  const isHubCall = isRead || action === "end";
  if (isHubCall && answeredByFault(call)) return;
  if (isHubCall) {
    const delay = getFaultBehavior(call.run.faultMode).delayMilliseconds;
    if (delay > 0) await sleep(delay);
  }
  if (call.checks.refusalOfParameter("/pam/requests/{id}", "get", "id", id)) return refuse(call, "The request id does not match the contract");

  const stored = call.state.find(id);
  if (!stored) {
    sendProblem(call.response, 404, "not_found", "No such request in this run");
    return log(call, "not_found");
  }

  if (isRead) {
    sendJson(call.response, 200, toWire(stored));
    return log(call, "read");
  }
  if (action === "end") return endRequest(call, stored);
  return decide(call, stored, action as "approve" | "deny");
}

function endRequest(call: Call, stored: StoredRequest): void {
  if (idempotencyKeyOf(call, CONTRACT_PATHS.end, "post") === null) return;
  if (!call.state.end(stored)) {
    sendProblem(call.response, 409, "conflict", "The request is not an active elevation");
    return log(call, "conflict");
  }
  sendJson(call.response, 200, toWire(stored));
  log(call, "ended");
}

async function decide(call: Call, stored: StoredRequest, action: "approve" | "deny"): Promise<void> {
  const path = action === "approve" ? CONTRACT_PATHS.approve : CONTRACT_PATHS.deny;
  if (idempotencyKeyOf(call, path, "post") === null) return;
  const body = await bodyFor(call, path, "post");
  if (body === undefined) return;

  const { approverId } = body as { approverId: string };
  const now = call.clock.now();
  if (action === "approve") {
    const decision = call.state.approve(stored, approverId, now);
    if (decision.kind === "conflict") sendProblem(call.response, 409, "conflict", "The request is not awaiting approval");
    else if (decision.kind === "refused") sendProblem(call.response, 403, decision.refusal, "The tool refused this approval");
    else sendJson(call.response, 200, toWire(decision.request));
    return log(call, decision.kind);
  }
  const decision = call.state.deny(stored, approverId, now);
  if (decision.kind === "conflict") sendProblem(call.response, 409, "conflict", "The request is not awaiting approval");
  else if (decision.kind === "forbidden") sendProblem(call.response, 403, "forbidden", "This person is not an approver");
  else sendJson(call.response, 200, toWire(decision.request));
  log(call, decision.kind);
}

/** The position a list read starts from, or undefined after answering 400 for a parameter that is not declared, not valid, or not issued here. */
function startOfRead(call: Call, path: string): number | undefined {
  const query = call.url.searchParams;
  for (const name of query.keys()) {
    if (!LIST_QUERY.includes(name)) return void refuse(call, `The query has a parameter the contract does not declare: ${name.slice(0, 32)}`);
  }
  for (const [name, value] of query.entries()) {
    const refusal = call.checks.refusalOfParameter(path, "get", name, value);
    if (refusal) return void refuse(call, refusal);
  }
  // A page token continues a read; otherwise the cursor says where the last read ended. Both must be ones this mock issued.
  const continuation = query.get("pageToken");
  const cursor = query.get("cursor");
  const position = call.state.positionOf(continuation ?? cursor);
  if (position === undefined || (continuation !== null && call.state.positionOf(cursor) === undefined)) {
    return void refuse(call, "The cursor or page token was not issued by this mock");
  }
  return position;
}

function pageSizeOf(call: Call): number {
  return Number(call.url.searchParams.get("pageSize") ?? DEFAULT_PAGE_SIZE);
}

async function listRequests(call: Call): Promise<void> {
  if (answeredByFault(call)) return;
  const delay = getFaultBehavior(call.run.faultMode).delayMilliseconds;
  if (delay > 0) await sleep(delay);
  const from = startOfRead(call, CONTRACT_PATHS.list);
  if (from === undefined) return;

  const page = call.state.requestsChangedAfter(from, pageSizeOf(call));
  // Duplicate mode: the first item comes twice, so a reader that takes each id once is proved.
  const items = call.run.faultMode === "duplicate" && page.items.length > 0 ? [page.items[0], ...page.items] : page.items;
  sendJson(call.response, 200, { requests: items.map(toWire), cursor: page.next, ...(page.more ? { "nextPageToken": page.next } : {}) });
  log(call, "listed");
}

async function listAttempts(call: Call): Promise<void> {
  if (answeredByFault(call)) return;
  const delay = getFaultBehavior(call.run.faultMode).delayMilliseconds;
  if (delay > 0) await sleep(delay);
  const from = startOfRead(call, CONTRACT_PATHS.attempts);
  if (from === undefined) return;

  const page = call.state.refusedAttemptsAfter(from, pageSizeOf(call));
  const items = call.run.faultMode === "duplicate" && page.items.length > 0 ? [page.items[0], ...page.items] : page.items;
  sendJson(call.response, 200, { attempts: items.map(attemptToWire), cursor: page.next, ...(page.more ? { "nextPageToken": page.next } : {}) });
  log(call, "listed");
}

function reset(call: Call): void {
  if (idempotencyKeyOf(call, "/pam/reset", "post") === null) return;
  call.state.reset();
  sendNoContent(call.response);
  log(call, "reset");
}

async function setFault(call: Call): Promise<void> {
  const body = await bodyFor(call, CONTRACT_PATHS.fault, "put");
  if (body === undefined) return;
  call.state.setFaultMode((body as { mode: string }).mode);
  sendNoContent(call.response);
  log(call, "fault_set");
}

async function setGroups(call: Call): Promise<void> {
  const body = await bodyFor(call, CONTRACT_PATHS.groups, "put");
  if (body === undefined) return;
  call.state.setGroups(body as Parameters<PamState["setGroups"]>[0]);
  sendNoContent(call.response);
  log(call, "groups_set");
}

function showStatus(call: Call): void {
  sendJson(call.response, 200, {
    mock: "sys-012",
    mockVersion: MOCK_VERSION,
    copiesInterface: COPIES_INTERFACE,
    pamFaultMode: call.state.faultMode,
    supportGroupMembersNow: call.state.supportGroupMembersNow(),
    approvalAttempts: call.state.latestAttempts().map(attemptToWire),
  });
  log(call, "status");
}
