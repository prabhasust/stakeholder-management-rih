// The flows mock: stands in for Power Automate (SYS-007) for CON-09 (F-012, FR-014, FR-015).
// Test code, never deployed to a client (SIM-MCK-18, CF-17). Copies three operations of the Power Automate
// management interface from contracts/power-automate/flows.openapi.yaml, the file CON-09 also reads.
// Left out: see LIMITS.md.
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { HELD_AT_REVIEWED_VERSION } from "../../data/synthetic/held-seeds";
import { applyMockFaultToResponse, getFaultBehavior } from "../shared/fault-modes";
import { findFixedPersona } from "../shared/persona";
import { MockRunManager, type MockRunManagerOptions } from "../shared/run-manager";
import { loadMockSeed } from "../shared/seed-loader";
import { FlowState, type FlowsSeedShape, type StoredFlowRun } from "./flow-state";

export const FLOWS_CONTRACT_PATH = "contracts/power-automate/flows.openapi.yaml";
export const FLOWS_API_VERSION = "2016-11-01";
const BACKGROUND_SERVICE_PERSONA = "MOCK-BACKGROUND-SERVICE-PERSONA";
const FLOWS_SEED_NAME = "sys-007";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FLOWS_BASE = "/providers/Microsoft.ProcessSimple/environments/([A-Za-z0-9-]{1,64})/flows/([A-Za-z0-9-]{1,64})";

export interface FlowsMockOptions {
  /** The time the mock treats as "now"; tests fix it to check re-based dates. */
  now?: () => Date;
  /** The `slow` fault delay. Defaults to the F-002 value, 10 seconds. */
  slowDelayMilliseconds?: number;
  /** The pack version the seed must carry. Defaults to the version in data/synthetic/generated/pack.json. */
  expectedPackVersion?: string;
  maxBodyBytes?: number;
  /**
   * Passed to the run manager, so the full local start can make this manager the one every mock shares, with the
   * same `default` run as the identity mock.
   */
  defaultRun?: MockRunManagerOptions["defaultRun"];
}

export interface FlowsMock {
  manager: FlowsRunManager;
  server: Server;
  /** Creates a mock run on the flows seed and returns its run-bound mock credential. */
  createRun(personaId?: string): { runId: string; credential: string };
  /** Test hook: make list replies carry this `nextLink` (used to try the same-origin rule). */
  setNextLink(url: string | undefined): void;
}

/** F-002 run manager that also keeps flow state for each run, and checks the seed's pack version. */
export class FlowsRunManager extends MockRunManager {
  private readonly states = new Map<string, FlowState>();
  private readonly runByCredential = new Map<string, string>();

  public constructor(private readonly now: () => Date, private readonly expectedPackVersion: string, options: MockRunManagerOptions = {}) {
    super(undefined, options);
  }

  public override create(personaId: string, seedName: string) {
    const seed = loadMockSeed(seedName);
    // A seed held at its reviewed generation (data/synthetic/held-seeds.ts) is expected at that version.
    const expected = HELD_AT_REVIEWED_VERSION[seedName] ?? this.expectedPackVersion;
    if (seed.packVersion !== expected) {
      throw new Error(`Seed ${seedName} has pack version ${seed.packVersion}, but the generated pack version is ${expected}`);
    }
    const run = super.create(personaId, seedName);
    this.runByCredential.set(run.credential.credential, run.runId);
    return run;
  }

  public override reset(runId: string, personaId: string): boolean {
    const wasReset = super.reset(runId, personaId);
    // The next call builds the state again from the seed.
    if (wasReset) this.states.delete(runId);
    return wasReset;
  }

  public override end(runId: string): boolean {
    const run = this.getRun(runId);
    if (run) this.runByCredential.delete(run.credential.credential);
    this.states.delete(runId);
    return super.end(runId);
  }

  /**
   * Built on first use, not when the run is made: when every mock shares this manager, most runs belong to another
   * mock and their seeds hold no flows.
   */
  public stateFor(runId: string): FlowState | undefined {
    const run = this.getRun(runId);
    if (!run) return undefined;
    let state = this.states.get(runId);
    if (!state) {
      state = new FlowState(run.seed as FlowsSeedShape, this.now());
      this.states.set(runId, state);
    }
    return state;
  }

  public runIdForCredential(credential: string): string | undefined {
    return this.runByCredential.get(credential);
  }
}

/** Reads the contract file at start, so the mock and CON-09 can never run on different copies by accident. */
function loadFlowsContract(): string {
  if (!existsSync(FLOWS_CONTRACT_PATH)) throw new Error("Flows contract is missing");
  const contract = readFileSync(FLOWS_CONTRACT_PATH, "utf8");
  if (!contract.includes("version: 1.0.0")) throw new Error("Flows contract version mismatch");
  return contract;
}

function generatedPackVersion(): string {
  const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { packVersion: string };
  return pack.packVersion;
}

export function createFlowsMock(options: FlowsMockOptions = {}): FlowsMock {
  loadFlowsContract();
  const now = options.now ?? (() => new Date());
  const manager = new FlowsRunManager(now, options.expectedPackVersion ?? generatedPackVersion(), { defaultRun: options.defaultRun });
  let nextLink: string | undefined;
  const server = createServer((request, response) => {
    void handle(request, response, manager, options, now, () => nextLink).catch(() => {
      sendError(response, 500, "InternalError", "The flows mock failed");
    });
  });
  return {
    manager,
    server,
    createRun(personaId = BACKGROUND_SERVICE_PERSONA) {
      const run = manager.create(personaId, FLOWS_SEED_NAME);
      return { runId: run.runId, credential: run.credential.credential };
    },
    setNextLink(url) {
      nextLink = url;
    },
  };
}

function sendJson(response: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  response.statusCode = status;
  response.setHeader("content-type", "application/json");
  for (const [name, value] of Object.entries(headers)) response.setHeader(name, value);
  response.end(JSON.stringify(body));
}

/** The copied error format of the interface: `{ error: { code, message } }`. */
function sendError(response: ServerResponse, status: number, code: string, message: string, headers: Record<string, string> = {}): void {
  sendJson(response, status, { error: { code, message } }, headers);
}

function readBody(request: IncomingMessage, maxBytes: number): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let received = 0;
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => {
      received += chunk.length;
      if (received > maxBytes) {
        reject(new Error("Input limit exceeded"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8");
      if (text === "") return resolve({});
      try {
        const parsed: unknown = JSON.parse(text);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("not an object");
        resolve(parsed as Record<string, unknown>);
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    request.on("error", reject);
  });
}

/** The `nextLink` of a full page: the same address, asking for the next slice. It stays on the mock's own origin. */
function nextPageLink(request: IncomingMessage, url: URL, top: number, nextSkip: number): string {
  const link = new URL(`${url.protocol}//${request.headers.host}${url.pathname}`);
  link.searchParams.set("api-version", FLOWS_API_VERSION);
  link.searchParams.set("$top", String(top));
  link.searchParams.set("$skiptoken", String(nextSkip));
  return link.toString();
}

function toFlowRun(run: StoredFlowRun): Record<string, unknown> {
  return {
    name: run.name,
    properties: {
      status: run.status,
      startTime: run.startTime,
      ...(run.endTime === undefined ? {} : { endTime: run.endTime }),
      trigger: { name: run.triggerName },
      correlation: { clientTrackingId: run.clientTrackingId },
    },
  };
}

async function handle(
  request: IncomingMessage,
  response: ServerResponse,
  manager: FlowsRunManager,
  options: FlowsMockOptions,
  now: () => Date,
  getNextLink: () => string | undefined,
): Promise<void> {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");
  const startMatch = new RegExp(`^${FLOWS_BASE}/triggers/([A-Za-z0-9_-]{1,64})/run$`).exec(url.pathname);
  const listMatch = new RegExp(`^${FLOWS_BASE}/runs$`).exec(url.pathname);
  const getMatch = new RegExp(`^${FLOWS_BASE}/runs/([A-Za-z0-9-]{1,64})$`).exec(url.pathname);
  const operation = request.method === "POST" && startMatch ? "runFlowTrigger"
    : request.method === "GET" && listMatch ? "listFlowRuns"
      : request.method === "GET" && getMatch ? "getFlowRun" : undefined;
  if (!operation) return sendError(response, 404, "NotFound", "No such operation");

  // 1. Only a run-bound mock credential is accepted; any other bearer is 401 (SIM-M365-04, T-09).
  const authorization = request.headers.authorization;
  const credential = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;
  const runId = credential?.startsWith("MOCK-TOKEN-") ? manager.runIdForCredential(credential) : undefined;
  if (!credential || !runId || !manager.isCredentialAccepted(runId, credential)) {
    return sendError(response, 401, "InvalidAuthenticationToken", "The access token is missing or not accepted");
  }
  const run = manager.getRun(runId);
  const state = manager.stateFor(runId);
  if (!run || !state) return sendError(response, 404, "NotFound", "The mock run has ended");
  const persona = findFixedPersona(run.personaId);

  // 2. The declared inputs. The caller's request identifier is logged unchanged (SIM-MCK-12).
  const requestId = request.headers["x-ms-client-request-id"];
  const trackingId = request.headers["x-ms-client-tracking-id"];
  const receivedNames: string[] = [];
  if (requestId !== undefined) receivedNames.push("x-ms-client-request-id");
  if (trackingId !== undefined) receivedNames.push("x-ms-client-tracking-id");
  for (const name of url.searchParams.keys()) receivedNames.push(name);
  let body: Record<string, unknown> = {};
  try {
    body = request.method === "POST" ? await readBody(request, options.maxBodyBytes ?? 4096) : {};
  } catch {
    return sendError(response, 400, "InvalidRequest", "The request body is not valid");
  }
  receivedNames.push(...Object.keys(body));

  const logRequest = (status: number): void => {
    manager.recordRequest(runId, {
      requestIdentifier: typeof requestId === "string" && UUID_PATTERN.test(requestId) ? requestId : randomUUID(),
      fieldNames: receivedNames,
      dataClasses: ["general"],
      outcome: `${operation}:${status}`,
    });
  };
  const fail = (status: number, code: string, message: string, headers: Record<string, string> = {}): void => {
    logRequest(status);
    sendError(response, status, code, message, headers);
  };

  if (url.searchParams.get("api-version") !== FLOWS_API_VERSION) return fail(400, "InvalidApiVersion", "api-version 2016-11-01 is required");
  if (typeof requestId !== "string" || !UUID_PATTERN.test(requestId)) return fail(400, "InvalidRequest", "x-ms-client-request-id must be a UUID");
  if (operation === "runFlowTrigger" && (typeof trackingId !== "string" || trackingId.length < 1 || trackingId.length > 128)) {
    return fail(400, "InvalidRequest", "x-ms-client-tracking-id is required");
  }
  // TriggerRunRequest declares no field: anything in the body is refused and only its name is logged.
  if (Object.keys(body).length > 0) return fail(400, "InvalidRequest", "The request body declares no fields");

  // 3. The fixed fault modes of F-002, rendered in the copied error format.
  const fault = getFaultBehavior(run.faultMode);
  if (run.faultMode === "down") return fail(503, "ServiceUnavailable", "The flows service is unavailable");
  if (run.faultMode === "throttled") {
    const throttled = applyMockFaultToResponse("throttled", 200, {});
    return fail(429, "TooManyRequests", "Too many requests", { "Retry-After": String(throttled.retryAfterSeconds ?? 30) });
  }
  if (fault.delayMilliseconds > 0) {
    const delay = options.slowDelayMilliseconds ?? fault.delayMilliseconds;
    await new Promise<void>((resolve) => setTimeout(resolve, delay).unref());
  }

  // 4. Permission: only a persona with flows:run may start a flow. Reads are decided by the seed's
  // permittedViewers instead, so a persona that may not see a run gets an empty list (SIM-MCK-16).
  if (operation === "runFlowTrigger" && !persona?.scope.includes("flows:run")) {
    return fail(403, "Forbidden", "The caller lacks flows:run");
  }

  const flowName = (startMatch ?? listMatch ?? getMatch)?.[2] as string;
  const flow = state.findFlow(flowName);
  if (!flow) return fail(404, "FlowNotFound", "No such flow");

  if (operation === "runFlowTrigger") {
    const triggerName = (startMatch as RegExpExecArray)[3];
    if (triggerName !== flow.manualTriggerName && triggerName !== flow.recurrenceTriggerName) {
      return fail(404, "TriggerNotFound", "No such trigger");
    }
    // The `duplicate` fault applies the start twice; the second application with the same tracking id returns the first run.
    const applications = run.faultMode === "duplicate" ? 2 : 1;
    let started: StoredFlowRun | undefined;
    for (let attempt = 0; attempt < applications; attempt += 1) {
      started = (attempt > 0 ? state.findByTrackingId(flowName, trackingId as string) : undefined)
        ?? state.startRun(flowName, triggerName, trackingId as string, run.personaId, now());
    }
    logRequest(202);
    const reply = run.faultMode === "bad_data" ? state.malformedFixture() : toFlowRun(started as StoredFlowRun);
    return sendJson(response, 202, reply);
  }

  if (operation === "getFlowRun") {
    const found = state.getRun(flowName, (getMatch as RegExpExecArray)[3], run.personaId, now());
    if (!found) return fail(404, "FlowRunNotFound", "No such run");
    logRequest(200);
    return sendJson(response, 200, run.faultMode === "bad_data" ? state.malformedFixture() : toFlowRun(found));
  }

  // listFlowRuns, paged with $top and $skiptoken.
  const top = Math.min(Math.max(Number(url.searchParams.get("$top") ?? 50) || 50, 1), 50);
  const skip = Math.max(Number(url.searchParams.get("$skiptoken") ?? 0) || 0, 0);
  const visible = state.listRuns(flowName, run.personaId, now());
  const page = visible.slice(skip, skip + top);
  const hostileOrNext = getNextLink() ?? (skip + top < visible.length ? nextPageLink(request, url, top, skip + top) : undefined);
  logRequest(200);
  const value = run.faultMode === "bad_data" ? [state.malformedFixture()] : page.map(toFlowRun);
  return sendJson(response, 200, { value, ...(hostileOrNext === undefined ? {} : { nextLink: hostileOrNext }) });
}
