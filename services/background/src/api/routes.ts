// One handler per operation of the job-control contract (contracts/background/job-control.openapi.yaml).
import { randomUUID } from "node:crypto";
import type { ActionResult, HeldAsideActions } from "../domain/held-aside";
import type { Job, WorkItem } from "../domain/job";
import type { JobRunner } from "../domain/job-runner";
import type { AuditLog } from "../domain/ports/audit-log";
import type { CallerVerifier, VerifiedCaller } from "../domain/ports/caller-verifier";
import type { Clock } from "../domain/ports/clock";
import type { RunHistoryStore } from "../domain/ports/run-history-store";
import type { SupportAlertSink } from "../domain/ports/support-alert-sink";
import type { WorkItemStore } from "../domain/ports/work-item-store";
import { createRunHistoryEntry } from "../domain/run-history";
import {
  AuditUnavailableError, HELD_ASIDE_READERS, RUN_HISTORY_READERS, type TriggerPolicy,
} from "../domain/trigger-policy";
import {
  callerKindNotAllowed, dependencyUnavailable, invalidInput, notFound, problem, unauthenticated, type ApiResponse,
} from "./problem";
import { checkIdempotencyKey, checkPaging, checkStartJobRequest, isItemRef, isJobId, isUuid, nextCursor } from "./validate";

export interface ApiRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  bearer?: string;
  idempotencyKey?: string;
  elevationRef?: string;
  /** The parsed JSON body, or nothing when the request had none. */
  body?: unknown;
}

export interface RouterDeps {
  verifier: CallerVerifier;
  policy: TriggerPolicy;
  runner: JobRunner;
  actions: HeldAsideActions;
  history: RunHistoryStore;
  items: WorkItemStore;
  alerts: SupportAlertSink;
  audit: AuditLog;
  clock: Clock;
}

export type Router = (request: ApiRequest) => Promise<ApiResponse>;

const JOB_RUNS = /^\/v1\/jobs\/([^/]+)\/runs$/;
const RUN = /^\/v1\/runs\/([^/]+)$/;
const HELD_ASIDE_ACTION = /^\/v1\/held-aside-items\/([^/]+)\/(send-back|discard|content)$/;

export function createRouter(deps: RouterDeps): Router {
  const replies = new Map<string, ApiResponse>();

  /** A write takes an Idempotency-Key; the same key from the same caller returns the first reply (API-08, BE-13). */
  async function idempotent(request: ApiRequest, handle: () => Promise<ApiResponse>): Promise<ApiResponse> {
    if (!checkIdempotencyKey(request.idempotencyKey)) return invalidInput("The Idempotency-Key header is required (8 to 128 characters)");
    const key = `${request.bearer ?? ""}|${request.method} ${request.path}|${request.idempotencyKey}`;
    const earlier = replies.get(key);
    if (earlier) return earlier;
    const reply = await handle();
    if (reply.status < 500 && reply.status !== 429) replies.set(key, reply);
    return reply;
  }

  async function route(request: ApiRequest): Promise<ApiResponse> {
    const { method, path } = request;
    if (method === "GET" && path === "/health/live") return { status: 200, body: { status: "ok" } };
    if (method === "GET" && path === "/health/ready") return readiness(deps);

    const caller = await deps.verifier.verify(request.bearer);
    if (method === "GET" && path === "/v1/jobs") return listJobs(deps, caller);
    if (method === "GET" && path === "/v1/held-aside-items") return listHeldAsideItems(deps, caller, request);

    const runs = JOB_RUNS.exec(path);
    if (runs && method === "POST") return idempotent(request, () => startJobNow(deps, caller, runs[1], request));
    if (runs && method === "GET") return listRuns(deps, caller, runs[1], request);

    const run = RUN.exec(path);
    if (run && method === "GET") return getRun(deps, caller, run[1]);

    const action = HELD_ASIDE_ACTION.exec(path);
    if (action && isItemRef(action[1])) {
      const [, itemRef, operation] = action;
      if (operation === "send-back" && method === "POST") return idempotent(request, async () => sendBack(deps, caller, itemRef));
      if (operation === "discard" && method === "POST") return idempotent(request, async () => discard(deps, caller, itemRef, request));
      if (operation === "content" && method === "GET") return readContent(deps, caller, itemRef, request);
    }

    return notFound("operation");
  }

  return async (request) => {
    try {
      return await route(request);
    } catch (error) {
      if (error instanceof AuditUnavailableError) return dependencyUnavailable();
      throw error;
    }
  };
}

function denied(caller: VerifiedCaller, allowedKinds: Parameters<TriggerPolicy["decideRead"]>[1], policy: TriggerPolicy): ApiResponse | undefined {
  const decision = policy.decideRead(caller, allowedKinds);
  if (decision.allowed) return undefined;
  return decision.status === 401 ? unauthenticated() : callerKindNotAllowed();
}

function listJobs(deps: RouterDeps, caller: VerifiedCaller): ApiResponse {
  const refusal = denied(caller, RUN_HISTORY_READERS, deps.policy);
  if (refusal) return refusal;
  const jobs = deps.runner.listJobs().map((job) => ({ jobId: job.jobId, schedule: { ...job.schedule }, connectors: [...job.connectors] }));
  return { status: 200, body: { jobs } };
}

async function listRuns(deps: RouterDeps, caller: VerifiedCaller, jobId: string, request: ApiRequest): Promise<ApiResponse> {
  const refusal = denied(caller, RUN_HISTORY_READERS, deps.policy);
  if (refusal) return refusal;
  if (!isJobId(jobId) || !deps.runner.getJob(jobId)) return notFound("job");
  const paging = checkPaging(request.query);
  if (!paging.ok) return invalidInput(paging.detail);
  const all = await deps.history.listForJob(jobId);
  const { offset, pageSize } = paging.value;
  const cursor = nextCursor(offset, pageSize, all.length);
  return { status: 200, body: { runs: all.slice(offset, offset + pageSize), ...(cursor === undefined ? {} : { nextCursor: cursor }) } };
}

async function getRun(deps: RouterDeps, caller: VerifiedCaller, runId: string): Promise<ApiResponse> {
  const refusal = denied(caller, RUN_HISTORY_READERS, deps.policy);
  if (refusal) return refusal;
  if (!isUuid(runId)) return invalidInput("runId must be a UUID");
  const entry = await deps.history.get(runId);
  return entry ? { status: 200, body: entry } : notFound("run");
}

async function listHeldAsideItems(deps: RouterDeps, caller: VerifiedCaller, request: ApiRequest): Promise<ApiResponse> {
  const refusal = denied(caller, HELD_ASIDE_READERS, deps.policy);
  if (refusal) return refusal;
  const paging = checkPaging(request.query);
  if (!paging.ok) return invalidInput(paging.detail);
  const all = (await deps.items.listHeldAside()).map(summaryOf);
  const { offset, pageSize } = paging.value;
  const cursor = nextCursor(offset, pageSize, all.length);
  return { status: 200, body: { items: all.slice(offset, offset + pageSize), ...(cursor === undefined ? {} : { nextCursor: cursor }) } };
}

/** The list view: references, scope and sensitivity, never content (D-Q5). */
function summaryOf(item: WorkItem): Record<string, unknown> {
  return {
    itemRef: item.itemRef,
    jobId: item.jobId,
    runId: item.heldAsideRunId,
    state: item.state,
    failureCategory: item.lastFailureCategory,
    heldAsideAt: item.heldAsideAt,
    scope: item.scope,
    sensitivity: item.sensitivity,
  };
}

async function startJobNow(deps: RouterDeps, caller: VerifiedCaller, jobId: string, request: ApiRequest): Promise<ApiResponse> {
  if (!isJobId(jobId)) return notFound("job");
  const job = deps.runner.getJob(jobId);

  const decision = await deps.policy.decideManualStart(caller, jobId);
  if (!decision.allowed) {
    if (job) {
      const now = deps.clock.now().toISOString();
      await deps.history.add(createRunHistoryEntry({
        runId: randomUUID(),
        jobId,
        startedBy: "manual",
        startTime: now,
        endTime: now,
        outcome: "refused",
        refusal: { reasonCategory: decision.reason },
        auditRecordRef: decision.auditRecordRef,
        requestIdentifier: randomUUID(),
      }));
    }
    return decision.status === 401
      ? problem(401, "unauthenticated", "Sign-in is required", { auditRecordRef: decision.auditRecordRef })
      : problem(403, decision.reason === "not-hub-administrator" ? "not-hub-administrator" : "caller-kind-not-allowed", "This caller may not start a job", { auditRecordRef: decision.auditRecordRef });
  }

  if (!job) return notFound("job");
  const checked = checkStartJobRequest(request.body);
  if (!checked.ok) return invalidInput(checked.detail);
  if (checked.value.triggeringEventTime !== undefined && !acceptsEventTime(job)) {
    return invalidInput("triggeringEventTime is not accepted for this job");
  }

  const runId = randomUUID();
  const auditRecordRef = await deps.policy.recordUse(caller, jobId, runId);
  const started = await deps.runner.start(job, {
    startedBy: "manual",
    runId,
    auditRecordRef,
    triggeringEventTime: checked.value.triggeringEventTime,
  });
  if (started.overlapped) {
    return problem(409, "run-active", "A run of this job is already active", { activeRunRef: started.entry.activeRunRef, auditRecordRef });
  }
  return { status: 202, body: started.entry };
}

async function sendBack(deps: RouterDeps, caller: VerifiedCaller, itemRef: string): Promise<ApiResponse> {
  const result = await deps.actions.sendBack(caller, itemRef);
  return result.ok ? { status: 202, body: result.value } : refusalReply(result);
}

async function discard(deps: RouterDeps, caller: VerifiedCaller, itemRef: string, request: ApiRequest): Promise<ApiResponse> {
  const body = request.body;
  if (body !== undefined && (typeof body !== "object" || body === null || Array.isArray(body))) return invalidInput("The body must be an object");
  const result = await deps.actions.discard(caller, itemRef, (body ?? {}) as Record<string, unknown>);
  return result.ok ? { status: 200, body: summaryOf(result.value) } : refusalReply(result);
}

async function readContent(deps: RouterDeps, caller: VerifiedCaller, itemRef: string, request: ApiRequest): Promise<ApiResponse> {
  const result = await deps.actions.readContent(caller, itemRef, request.elevationRef);
  return result.ok ? { status: 200, body: result.value } : refusalReply(result);
}

/** Turns an action refusal into the problem the contract names for it. */
function refusalReply(result: Extract<ActionResult<unknown>, { ok: false }>): ApiResponse {
  switch (result.refusal) {
    case "unauthenticated": return unauthenticated();
    case "caller-kind-not-allowed": return callerKindNotAllowed();
    case "not-hub-administrator": return problem(403, "not-hub-administrator", "Only a hub administrator may do this");
    case "elevation-required": return problem(403, "elevation-required", "An approved elevation is required to read content");
    case "not-found": return notFound("held-aside item");
    case "item-not-held-aside": return problem(409, "item-not-held-aside", "The item is not held aside");
    case "run-active": return problem(409, "run-active", "A run of the job is active", { activeRunRef: result.activeRunRef });
    case "reason-required": return problem(400, "reason-required", "A reason category is required to discard an item");
    case "invalid-input": return invalidInput(result.detail ?? "The input does not match the contract");
  }
}

function acceptsEventTime(job: Job): boolean {
  return job.acceptsTriggeringEventTime === true;
}

function readiness(deps: RouterDeps): ApiResponse {
  const dependencies: Record<string, "ok" | "unavailable" | "circuit-open"> = {};
  for (const [connectorId, state] of Object.entries(deps.runner.circuitStates())) {
    dependencies[connectorId] = state === "open" ? "circuit-open" : "ok";
  }
  dependencies["CON-13"] = deps.alerts.readiness();
  // An action that cannot be audited is refused, so a service that cannot audit is not ready.
  if (!deps.audit.isAvailable()) return { status: 503, body: { status: "not-ready", dependencies } };
  const degraded = Object.values(dependencies).some((state) => state !== "ok");
  return { status: 200, body: { status: degraded ? "degraded" : "ok", dependencies } };
}
