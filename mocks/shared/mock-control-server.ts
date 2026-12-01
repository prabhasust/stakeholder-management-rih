// Loopback mock-control HTTP service for FR-007 and FR-015.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { createServer as createSecureServer, type Server as SecureServer } from "node:https";
import { randomUUID } from "node:crypto";
import { filterMockRecords, findFixedPersona, type SyntheticMockRecord } from "./persona";
import { applyMockFaultToResponse, isFaultMode, type FaultMode } from "./fault-modes";
import { MockRunManager } from "./run-manager";

export interface MockControlServerOptions {
  port?: number;
  manager?: MockRunManager;
  operationLimit?: number;
  maxBodyBytes?: number;
  runRetentionLimit?: number;
  /** F-004: when given, the service speaks HTTPS with TLS 1.2 or higher and refuses plain HTTP (NFR-002). */
  tls?: { cert: string | Buffer; key: string | Buffer };
}

function sendJson(response: ServerResponse, status: number, value: unknown): void {
  response.statusCode = status;
  response.setHeader("content-type", "application/json");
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
        request.pause();
        request.removeAllListeners("data");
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
  if (/^\/v1\/mock-runs\/.+\/reset$/.test(pathname) && request.method === "POST") return "reset";
  if (/^\/v1\/mock-runs\/.+\/fault$/.test(pathname) && request.method === "PUT") return "fault";
  if (/^\/v1\/mock-runs\/.+\/status$/.test(pathname) && request.method === "GET") return "status";
  if (/^\/v1\/mock-runs\/.+\/operation$/.test(pathname) && request.method === "POST") return "operation";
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
  const onRequest = (request: IncomingMessage, response: ServerResponse) => {
    void handleRequest(request, response, manager, options, operationLimits);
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
  sendJson(response, 404, { category: "not_found", retryable: false });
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
      requestIdentifier: randomUUID(),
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
      requestIdentifier: randomUUID(),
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
      requestIdentifier: randomUUID(),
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
      requestIdentifier: randomUUID(),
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
    requestIdentifier: randomUUID(),
    fieldNames: ["operation"],
    dataClasses: ["general"],
    outcome: run.faultMode,
  });
  if (faultResponse.delayMilliseconds > 0) {
    await new Promise((resolve) => setTimeout(resolve, faultResponse.delayMilliseconds));
  }
  if (faultResponse.retryAfterSeconds) {
    response.setHeader("Retry-After", String(faultResponse.retryAfterSeconds));
  }
  sendJson(response, faultResponse.status, faultResponse.body);
}
