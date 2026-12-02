// Loopback mock-control HTTP service for FR-007 and FR-015.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { createServer as createSecureServer, type Server as SecureServer } from "node:https";
import { randomUUID } from "node:crypto";
import { filterMockRecords, findFixedPersona, type SyntheticMockRecord } from "./persona";
import { applyMockFaultToResponse, isFaultMode, type FaultMode } from "./fault-modes";
import { MockRunManager, isSeedlessBackend, systemIdForSeed } from "./run-manager";
import type { BackendRouter } from "./backend-router";
import { MOCK_CONTROL_EXTENSIONS_CONTRACT, validateAgainstContract } from "./contract-loader";
import { handleEngineEvent, type EngineIntakeRegistry } from "./engine-intake-registry";
import { parseEngineEvent, receiptFor } from "./engine-event";
import { resolveRequestIdentifier } from "./request-log";

/** Engine events carry whole pack items, so their intake allows more than the 4 KB of the other operations (NFR-007). */
const ENGINE_EVENT_BODY_LIMIT = 256 * 1024;

export interface MockControlServerOptions {
  port?: number;
  manager?: MockRunManager;
  /** Where engine events are handed on; defaults to the manager's registry. */
  intakeRegistry?: EngineIntakeRegistry;
  operationLimit?: number;
  maxBodyBytes?: number;
  runRetentionLimit?: number;
  /** Backend mocks (F-008) mount their routes here, inside a run. */
  backendRouter?: BackendRouter;
  /** F-004: when given, the service speaks HTTPS with TLS 1.2 or higher and refuses plain HTTP (NFR-002). */
  tls?: { cert: string | Buffer; key: string | Buffer };
}

function sendJson(response: ServerResponse, status: number, value: unknown, contentType = "application/json"): void {
  response.statusCode = status;
  response.setHeader("content-type", contentType);
  response.end(JSON.stringify(value));
}

function readBearer(request: IncomingMessage): string | undefined {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) return undefined;
  return authorization.slice("Bearer ".length);
}

function readJson(request: IncomingMessage, maxBodyBytes = 4096): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let body = "";
    let rejected = false;
    let receivedBytes = 0;
    request.on("data", (chunk: Buffer | string) => {
      if (rejected) return;
      const chunkText = Buffer.isBuffer(chunk) ? chunk.toString("utf8") : chunk;
      receivedBytes += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunkText, "utf8");
      if (receivedBytes > maxBodyBytes) {
        rejected = true;
        request.removeAllListeners("data");
        // Drained, not paused: the reply can then be sent while a large upload is still arriving.
        request.resume();
        reject(new Error("Input limit exceeded"));
        return;
      }
      body += chunkText;
    });
    request.on("end", () => {
      if (rejected) return;
      try {
        resolve(body ? JSON.parse(body) as Record<string, unknown> : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

function hasOnlyKeys(body: Record<string, unknown>, allowedKeys: readonly string[]): boolean {
  return Object.keys(body).every((key) => allowedKeys.includes(key));
}

function urlPath(url: string | undefined): string {
  if (!url) return "/";
  return url.split("?")[0];
}

function getOperationName(request: IncomingMessage, pathname: string): string | undefined {
  if (request.method === "POST" && pathname === "/v1/mock-runs") return "create";
  if (request.method === "POST" && pathname === "/v1/seedless-mock-runs") return "create-seedless";
  if (/^\/v1\/mock-runs\/.+\/reset$/.test(pathname) && request.method === "POST") return "reset";
  if (/^\/v1\/mock-runs\/.+\/fault$/.test(pathname) && request.method === "PUT") return "fault";
  if (/^\/v1\/mock-runs\/.+\/status$/.test(pathname) && request.method === "GET") return "status";
  if (/^\/v1\/mock-runs\/.+\/operation$/.test(pathname) && request.method === "POST") return "operation";
  if (/^\/v1\/mock-runs\/.+\/clock$/.test(pathname) && request.method === "PUT") return "clock";
  if (/^\/v1\/mock-runs\/.+\/engine-events$/.test(pathname) && request.method === "POST") return "engine-events-post";
  if (/^\/v1\/mock-runs\/.+\/engine-events$/.test(pathname) && request.method === "GET") return "engine-events-get";
  return undefined;
}

function isRateLimited(
  operationLimits: Map<string, { count: number; resetAt: number }>,
  operation: string,
  operationLimit: number,
): boolean {
  const now = Date.now();
  const limit = operationLimits.get(operation);
  if (!limit || now >= limit.resetAt) {
    operationLimits.set(operation, { count: 1, resetAt: now + 60 * 1000 });
    return false;
  }
  if (limit.count >= operationLimit) return true;
  limit.count += 1;
  return false;
}

/** Creates the OpenAPI-compatible loopback mock-control HTTP server. */
export function createMockControlServer(options: MockControlServerOptions = {}): Server | SecureServer {
  const manager = options.manager ?? new MockRunManager(options.runRetentionLimit ?? 100);
  const operationLimits = new Map<string, { count: number; resetAt: number }>();
  const seedlessRunsByKey = new Map<string, string>();
  const onRequest = (request: IncomingMessage, response: ServerResponse) => {
    void handleRequest(request, response, manager, options, operationLimits, seedlessRunsByKey);
  };
  if (options.tls) return createSecureServer({ ...options.tls, minVersion: "TLSv1.2" }, onRequest);
  return createServer(onRequest);
}

async function handleRequest(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  options: MockControlServerOptions,
  operationLimits: Map<string, { count: number; resetAt: number }>,
  seedlessRunsByKey: Map<string, string>,
): Promise<void> {
  const operation = getOperationName(request, urlPath(request.url));
  if (!operation || isRateLimited(operationLimits, operation, options.operationLimit ?? 100)) {
    if (operation) {
      response.setHeader("Retry-After", "60");
      sendJson(response, 429, {
        category: "throttled",
        retryable: true,
        retryAfterSeconds: 60,
      });
      return;
    }
  }
  const url = new URL(request.url ?? "/", "http://127.0.0.1");
  if (request.method === "POST" && url.pathname === "/v1/mock-runs") {
    await handleCreate(request, response, manager, options);
    return;
  }
  if (request.method === "POST" && url.pathname === "/v1/seedless-mock-runs") {
    await handleCreateSeedless(request, response, manager, options, seedlessRunsByKey);
    return;
  }

  const resetMatch = /^\/v1\/mock-runs\/([A-Za-z0-9-]+)\/reset$/.exec(url.pathname);
  if (request.method === "POST" && resetMatch) {
    await handleRunOperation(request, response, manager, resetMatch[1], "reset", options);
    return;
  }
  const faultMatch = /^\/v1\/mock-runs\/([A-Za-z0-9-]+)\/fault$/.exec(url.pathname);
  if (request.method === "PUT" && faultMatch) {
    await handleRunOperation(request, response, manager, faultMatch[1], "fault", options);
    return;
  }
  const operationMatch = /^\/v1\/mock-runs\/([A-Za-z0-9-]+)\/operation$/.exec(url.pathname);
  if (request.method === "POST" && operationMatch) {
    await handleMockOperation(request, response, manager, operationMatch[1], options);
    return;
  }
  const statusMatch = /^\/v1\/mock-runs\/([A-Za-z0-9-]+)\/status$/.exec(url.pathname);
  if (request.method === "GET" && statusMatch) {
    await handleRunOperation(request, response, manager, statusMatch[1], "status", options);
    return;
  }
  const extensionMatch = /^\/v1\/mock-runs\/([A-Za-z0-9-]+)\/(clock|engine-events)$/.exec(url.pathname);
  if (extensionMatch && operation) {
    await handleExtensionOperation(request, response, manager, extensionMatch[1], operation, options);
    return;
  }
  if (options.backendRouter && await handleBackendRoute(request, response, manager, options.backendRouter, url.pathname)) {
    return;
  }
  sendJson(response, 404, { category: "not_found", retryable: false });
}

/** Sends a request inside a run to the backend that owns the path. Returns false when no backend owns it. */
async function handleBackendRoute(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  router: BackendRouter,
  pathname: string,
): Promise<boolean> {
  const inRun = /^\/v1\/mock-runs\/([A-Za-z0-9-]+)(\/.+)$/.exec(pathname);
  if (!inRun) return false;
  const [, runId, pathInsideRun] = inRun;
  const match = router.match(pathInsideRun);
  if (!match) return false;
  if (!manager.getRun(runId)) {
    sendJson(response, 404, { category: "not_found", retryable: false });
    return true;
  }
  if (!manager.isCredentialAccepted(runId, readBearer(request))) {
    const own = match.unauthenticatedReply;
    if (own) sendJson(response, 401, own.body, own.contentType);
    else sendJson(response, 401, { category: "bad_request", retryable: false });
    return true;
  }
  await match.handler(request, response, { runId, subPath: match.subPath });
  return true;
}

async function handleCreateSeedless(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  options: MockControlServerOptions,
  seedlessRunsByKey: Map<string, string>,
): Promise<void> {
  const problem = (status: number, category: "bad_request" | "unauthorised") =>
    sendJson(response, status, { category, retryable: false }, "application/problem+json");
  if (!readBearer(request)?.startsWith("MOCK-TOKEN-")) {
    problem(401, "unauthorised");
    return;
  }
  try {
    const body = await readJson(request, options.maxBodyBytes);
    const personaId = typeof body.personaId === "string" ? body.personaId : "";
    const backend = typeof body.backend === "string" ? body.backend : "";
    const key = request.headers["idempotency-key"];
    const keyIsBad = typeof key === "string" && !/^[A-Za-z0-9-]{8,128}$/.test(key);
    if (!hasOnlyKeys(body, ["personaId", "backend"]) || !findFixedPersona(personaId) || !isSeedlessBackend(backend) || keyIsBad) {
      problem(400, "bad_request");
      return;
    }
    // A repeated Idempotency-Key gives back the run it already made, not a second one.
    const earlierRunId = typeof key === "string" ? seedlessRunsByKey.get(key) : undefined;
    const run = (earlierRunId && manager.getRun(earlierRunId)) || manager.createSeedless(personaId, backend);
    if (typeof key === "string") seedlessRunsByKey.set(key, run.runId);
    manager.recordRequest(run.runId, {
      requestIdentifier: randomUUID(),
      fieldNames: ["personaId", "backend"],
      dataClasses: ["security"],
      outcome: "created",
    });
    sendJson(response, 201, {
      runId: run.runId,
      state: run.state,
      faultMode: run.faultMode,
      ready: true,
      credential: run.credential.credential,
    });
  } catch {
    problem(400, "bad_request");
  }
}

async function handleCreate(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  options: MockControlServerOptions,
): Promise<void> {
  try {
    const body = await readJson(request, options.maxBodyBytes);
    if (!hasOnlyKeys(body, ["personaId", "seedName"])) {
      sendJson(response, 400, { category: "bad_request", retryable: false });
      return;
    }
    const personaId = typeof body.personaId === "string" ? body.personaId : "";
    const seedName = typeof body.seedName === "string" ? body.seedName : "";
    if (!findFixedPersona(personaId) || !/^[-A-Za-z0-9]+$/.test(seedName) || seedName.length > 128) {
      sendJson(response, 400, { category: "bad_request", retryable: false });
      return;
    }
    const credential = readBearer(request);
    if (!credential?.startsWith("MOCK-TOKEN-")) {
      sendJson(response, 401, { category: "bad_request", retryable: false });
      return;
    }
    const run = manager.create(personaId, seedName);
    const status = manager.status(run.runId);
    if (!status) throw new Error("Mock run is not ready");
    manager.recordRequest(run.runId, {
      requestIdentifier: resolveRequestIdentifier(request.headers["x-request-id"]),
      fieldNames: ["personaId", "seedName"],
      dataClasses: ["security", "general"],
      outcome: "created",
    });
    sendJson(response, 201, {
      runId: run.runId,
      state: status.state,
      faultMode: status.faultMode,
      ready: status.ready,
      credential: run.credential.credential,
    });
  } catch {
    sendJson(response, 400, { category: "bad_request", retryable: false });
  }
}

async function handleRunOperation(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  runId: string,
  operation: "reset" | "fault" | "status",
  options: MockControlServerOptions,
): Promise<void> {
  const run = manager.status(runId);
  if (!run) {
    sendJson(response, 404, { category: "not_found", retryable: false });
    return;
  }
  const credential = readBearer(request);
  if (!credential || !manager.isCredentialAccepted(runId, credential)) {
    sendJson(response, 401, { category: "bad_request", retryable: false });
    return;
  }
  const runRecord = manager.getRun(runId);
  if (!runRecord) {
    sendJson(response, 404, { category: "not_found", retryable: false });
    return;
  }
  if (operation === "status" || operation === "reset") {
    try {
      const body = await readJson(request, options.maxBodyBytes);
      if (Object.keys(body).length > 0) {
        sendJson(response, 400, { category: "bad_request", retryable: false });
        return;
      }
    } catch {
      sendJson(response, 400, { category: "bad_request", retryable: false });
      return;
    }
  }
  if (operation === "status") {
    manager.recordRequest(runId, {
      requestIdentifier: resolveRequestIdentifier(request.headers["x-request-id"]),
      fieldNames: [],
      dataClasses: ["security"],
      outcome: "status",
    });
    sendJson(response, 200, manager.status(runId));
    return;
  }
  if (operation === "reset") {
    if (!manager.reset(run.runId, runRecord.personaId)) {
      sendJson(response, 409, { category: "conflict", retryable: false });
      return;
    }
    manager.recordRequest(runId, {
      requestIdentifier: resolveRequestIdentifier(request.headers["x-request-id"]),
      fieldNames: ["seedName"],
      dataClasses: ["general"],
      outcome: "reset",
    });
    response.statusCode = 204;
    response.end();
    return;
  }
  try {
    const body = await readJson(request, options.maxBodyBytes);
    if (!hasOnlyKeys(body, ["mode"]) || Object.keys(body).length !== 1) {
      sendJson(response, 400, { category: "bad_request", retryable: false });
      return;
    }
    const mode = typeof body.mode === "string" ? body.mode : "";
    if (!isFaultMode(mode)) {
      sendJson(response, 400, { category: "bad_request", retryable: false });
      return;
    }
    if (!manager.setFault(run.runId, runRecord.personaId, mode)) {
      sendJson(response, 403, { category: "conflict", retryable: false });
      return;
    }
    manager.recordRequest(runId, {
      requestIdentifier: resolveRequestIdentifier(request.headers["x-request-id"]),
      fieldNames: ["mode"],
      dataClasses: ["security"],
      outcome: mode,
    });
    response.statusCode = 204;
    response.end();
  } catch {
    sendJson(response, 400, { category: "bad_request", retryable: false });
  }
}

async function handleMockOperation(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  runId: string,
  options: MockControlServerOptions,
): Promise<void> {
  const run = manager.getRun(runId);
  if (!run) {
    sendJson(response, 404, { category: "not_found", retryable: false });
    return;
  }
  const credential = readBearer(request);
  if (!credential || !manager.isCredentialAccepted(runId, credential)) {
    sendJson(response, 401, { category: "bad_request", retryable: false });
    return;
  }
  try {
    const body = await readJson(request, options.maxBodyBytes);
    if (Object.keys(body).length > 0) {
      sendJson(response, 400, { category: "bad_request", retryable: false });
      return;
    }
  } catch {
    sendJson(response, 400, { category: "bad_request", retryable: false });
    return;
  }
  const faultResponse = applyMockFaultToResponse(
    run.faultMode,
    200,
    {
      recordMarker: "SIMULATED DATA",
      records: filterMockRecords(
        run.seed.records as readonly SyntheticMockRecord[],
        run.credential,
      ),
    },
  );
  manager.recordRequest(runId, {
    requestIdentifier: resolveRequestIdentifier(request.headers["x-request-id"]),
    fieldNames: ["operation"],
    dataClasses: ["general"],
    outcome: run.faultMode,
    origin: "hub",
  });
  if (faultResponse.delayMilliseconds > 0) {
    await new Promise((resolve) => setTimeout(resolve, faultResponse.delayMilliseconds));
  }
  if (faultResponse.retryAfterSeconds) {
    response.setHeader("Retry-After", String(faultResponse.retryAfterSeconds));
  }
  sendJson(response, faultResponse.status, faultResponse.body);
}

type ErrorCategory = "bad_request" | "unauthenticated" | "forbidden" | "not_found" | "conflict" | "too_large";

function sendError(response: ServerResponse, status: number, category: ErrorCategory, reason?: string): void {
  sendJson(response, status, { category, retryable: false, ...(reason ? { reason } : {}) });
}

/**
 * 404 when the run is unknown, 401 for a missing or non-mock credential, and 403 for a mock credential that
 * belongs to another run (mock-control 1.1.0). Returns true after it has answered.
 */
function refusedBeforeExtension(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  runId: string,
): boolean {
  if (!manager.getRun(runId)) { sendError(response, 404, "not_found"); return true; }
  const credential = readBearer(request);
  if (!credential?.startsWith("MOCK-TOKEN-")) { sendError(response, 401, "unauthenticated"); return true; }
  if (manager.isCredentialAccepted(runId, credential)) return false;
  if (manager.isCredentialIssued(credential)) sendError(response, 403, "forbidden");
  else sendError(response, 401, "unauthenticated");
  return true;
}

async function handleExtensionOperation(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  runId: string,
  operation: string,
  options: MockControlServerOptions,
): Promise<void> {
  if (refusedBeforeExtension(request, response, manager, runId)) return;
  if (operation === "engine-events-get") {
    manager.recordRequest(runId, {
      requestIdentifier: resolveRequestIdentifier(request.headers["x-request-id"]),
      fieldNames: [], dataClasses: ["general"], outcome: "engine-events-listed",
    });
    sendJson(response, 200, { runId, receipts: manager.listEngineReceipts(runId) });
    return;
  }
  let body: Record<string, unknown>;
  try {
    body = await readJson(request, operation === "clock" ? options.maxBodyBytes : ENGINE_EVENT_BODY_LIMIT);
  } catch (error) {
    if (error instanceof Error && error.message === "Input limit exceeded") sendError(response, 413, "too_large");
    else sendError(response, 400, "bad_request");
    return;
  }
  if (operation === "clock") handleClock(request, response, manager, runId, body);
  else await handleEngineEventIntake(request, response, manager, runId, body, options);
}

function handleClock(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  runId: string,
  body: Record<string, unknown>,
): void {
  if (validateAgainstContract(MOCK_CONTROL_EXTENSIONS_CONTRACT, "SimulatedClock", body).length > 0) {
    sendError(response, 400, "bad_request");
    return;
  }
  const result = manager.setClock(runId, body.simulatedTime as string, body.rate as number);
  if (result && !result.ok) {
    sendError(response, result.reason === "time-backwards" ? 409 : 400, result.reason === "time-backwards" ? "conflict" : "bad_request", result.reason);
    return;
  }
  manager.recordRequest(runId, {
    requestIdentifier: resolveRequestIdentifier(request.headers["x-request-id"]),
    fieldNames: ["simulatedTime", "rate"], dataClasses: ["general"], outcome: "clock-set",
  });
  response.statusCode = 204;
  response.end();
}

async function handleEngineEventIntake(
  request: IncomingMessage,
  response: ServerResponse,
  manager: MockRunManager,
  runId: string,
  body: Record<string, unknown>,
  options: MockControlServerOptions,
): Promise<void> {
  const event = parseEngineEvent(body);
  const run = manager.getRun(runId);
  if (!event || !run) { sendError(response, 400, "bad_request"); return; }
  const header = request.headers["x-request-id"];
  const requestIdentifier = resolveRequestIdentifier(typeof header === "string" ? header : event.requestIdentifier);
  const reply = await handleEngineEvent(options.intakeRegistry ?? manager.intakeRegistry, {
    runId, systemId: systemIdForSeed(run.seedName), personaId: run.personaId, event,
  });
  manager.recordRequest(runId, {
    requestIdentifier,
    fieldNames: ["eventType"],
    dataClasses: [...new Set(event.items.map((item) => item.dataClass))],
    outcome: reply.status === 202 ? "accepted" : `status-${reply.status}`,
    origin: "scenario-engine",
  });
  if (reply.status === 202) manager.recordEngineReceipt(runId, receiptFor(event, requestIdentifier));
  sendJson(response, reply.status, reply.status === 202 ? { requestIdentifier, outcome: "accepted" } : reply.body);
}
