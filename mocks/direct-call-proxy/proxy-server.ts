// The direct-call fault proxy (contracts/direct-call-proxy.openapi.yaml, FR-026 to FR-029): sits on the route of each
// direct call from the web app to a service mock, passes it through unchanged, or injects an error, a throttle or a delay.
// Loopback only. It forwards only the identity service mock and the services of the direct-call list, never a connector target.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { validateAgainstContract } from "../shared/contract-loader";
import {
  BodyTooLargeError, OperationRateLimiter, readBearer, readJsonBody, readRawBody, sameCredential, sendJson,
} from "../shared/http-helpers";
import { resolveRequestIdentifier } from "../shared/request-log";
import type { SimulationSettings } from "../scenario-engine/environment-guard";
import {
  ERROR_FAULT_STATUS, ProxyFaults, SLOW_FAULT_MILLISECONDS, THROTTLED_RETRY_AFTER_SECONDS, type ProxyFaultMode,
} from "./proxy-faults";
import { ProxyLog, type ProxyLogEntry } from "./proxy-log";
import { readProxyTargets, type ProxyTargets } from "./proxy-settings";

const CONTRACT = "specs/043-scenario-engine-and-simulation/contracts/direct-call-proxy.openapi.yaml";
const CALL_BODY_LIMIT_BYTES = 1024 * 1024;
const CONTROL_BODY_LIMIT_BYTES = 1024;
const UPSTREAM_TIMEOUT_MS = 30_000;
const RUN_ID = /^[a-f0-9]{32}$/;
const SERVICE = /^[a-z0-9-]{1,64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Headers that belong to one connection, not to the call; the proxy does not pass them on or back. */
const HOP_BY_HOP = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade", "host", "content-length", "content-encoding"];

export interface ProxyOptions {
  settings: SimulationSettings;
  /** The MOCK-TOKEN- credential that guards the control operations. */
  controlCredential: string;
  /** 0 picks a free port; defaults to the proxyPort setting. */
  port?: number;
  /** Replaces the real wait of the slow fault, so a test does not wait 10 seconds. */
  sleep?: (milliseconds: number) => Promise<void>;
  operationLimit?: number;
}

export interface RunningProxy {
  server: Server;
  url: string;
  faults: ProxyFaults;
  log: ProxyLog;
  close: () => Promise<void>;
}

const realSleep = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));

function refusal(response: ServerResponse, status: number, category: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}): void {
  sendJson(response, status, { category, retryable: false, ...extra }, headers);
}

class Proxy {
  public readonly faults = new ProxyFaults();
  public readonly log = new ProxyLog();
  private readonly limiter: OperationRateLimiter;
  private readonly sleep: (milliseconds: number) => Promise<void>;

  public constructor(private readonly targets: ProxyTargets, private readonly controlCredential: string, options: ProxyOptions) {
    this.limiter = new OperationRateLimiter(options.operationLimit ?? 100);
    this.sleep = options.sleep ?? realSleep;
  }

  public async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    if (url.pathname.startsWith("/direct/")) {
      await this.directCall(request, response, url);
      return;
    }
    await this.control(request, response, url);
  }

  private record(entry: Omit<ProxyLogEntry, "realTime">): void {
    this.log.record({ ...entry, realTime: new Date().toISOString() });
  }

  private async directCall(request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> {
    const match = /^\/direct\/([^/]+)(\/.*)?$/.exec(url.pathname);
    const service = match?.[1] ?? "";
    const runHeader = request.headers["x-scenario-run-id"];
    const scenarioRunId = typeof runHeader === "string" && RUN_ID.test(runHeader) ? runHeader : undefined;
    const requestIdentifier = resolveRequestIdentifier(request.headers["x-request-id"]);
    const fault = this.faults.get(scenarioRunId);
    const base = { requestIdentifier, ...(scenarioRunId ? { scenarioRunId } : {}), service: SERVICE.test(service) ? service : "invalid-service" };
    const refuse = (status: number, category: string): void => {
      this.record({ ...base, fault, outcome: "refused", status });
      refusal(response, status, category);
    };

    if (request.method !== "GET" && request.method !== "POST") return refuse(405, "method_not_allowed");
    if (!SERVICE.test(service) || !this.targets.has(service)) return refuse(403, "not_on_direct_call_list");
    let body: Buffer;
    try {
      body = await readRawBody(request, CALL_BODY_LIMIT_BYTES);
    } catch (failure) {
      if (failure instanceof BodyTooLargeError) return refuse(413, "too_large");
      throw failure;
    }
    if (fault === "error") return this.answerFault(response, base, fault, ERROR_FAULT_STATUS, { category: "unavailable", retryable: true });
    if (fault === "throttled") {
      return this.answerFault(response, base, fault, 429, { category: "throttled", retryable: true, retryAfterSeconds: THROTTLED_RETRY_AFTER_SECONDS },
        { "retry-after": String(THROTTLED_RETRY_AFTER_SECONDS) });
    }
    if (fault === "slow") await this.sleep(SLOW_FAULT_MILLISECONDS);
    await this.forward(request, response, { base, fault, body, path: `${match?.[2] ?? "/"}${url.search}`, requestIdentifier });
  }

  private answerFault(
    response: ServerResponse, base: Omit<ProxyLogEntry, "realTime" | "fault" | "outcome" | "status">, fault: ProxyFaultMode,
    status: number, body: Record<string, unknown>, headers: Record<string, string> = {},
  ): void {
    this.record({ ...base, fault, outcome: "fault-applied", status });
    sendJson(response, status, body, headers);
  }

  private async forward(
    request: IncomingMessage, response: ServerResponse,
    call: { base: Omit<ProxyLogEntry, "realTime" | "fault" | "outcome" | "status">; fault: ProxyFaultMode; body: Buffer; path: string; requestIdentifier: string },
  ): Promise<void> {
    const upstreamBase = this.targets.get(call.base.service);
    const unreachable = (): void => {
      this.record({ ...call.base, fault: call.fault, outcome: "upstream-unreachable", status: 502 });
      refusal(response, 502, "upstream_unreachable", { retryable: true });
    };
    if (upstreamBase === null || upstreamBase === undefined) return unreachable();
    const headers = new Headers();
    for (const [name, value] of Object.entries(request.headers)) {
      if (HOP_BY_HOP.includes(name) || name === "x-scenario-run-id" || value === undefined) continue;
      headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    }
    headers.set("x-request-id", call.requestIdentifier);
    try {
      const upstream = await fetch(`${upstreamBase}${call.path}`, {
        method: request.method, headers, redirect: "manual", signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        body: request.method === "POST" ? new Uint8Array(call.body) : undefined,
      });
      const reply = Buffer.from(await upstream.arrayBuffer());
      response.statusCode = upstream.status;
      upstream.headers.forEach((value, name) => { if (!HOP_BY_HOP.includes(name)) response.setHeader(name, value); });
      this.record({ ...call.base, fault: call.fault, outcome: call.fault === "slow" ? "fault-applied" : "forwarded", status: upstream.status });
      response.end(reply);
    } catch {
      unreachable();
    }
  }

  private async control(request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> {
    const operation = request.method === "PUT" && url.pathname === "/v1/proxy/fault" ? "fault"
      : request.method === "GET" && url.pathname === "/v1/proxy/status" ? "status"
        : request.method === "GET" && url.pathname === "/v1/proxy/log" ? "log" : undefined;
    if (!operation) return refusal(response, 404, "bad_request");
    const credential = readBearer(request);
    if (!credential?.startsWith("MOCK-TOKEN-")) return refusal(response, 401, "unauthenticated");
    if (!sameCredential(credential, this.controlCredential)) return refusal(response, 403, "forbidden");
    if (this.limiter.isLimited(operation)) {
      return refusal(response, 429, "throttled", { retryable: true, retryAfterSeconds: 60 }, { "retry-after": "60" });
    }
    let body: Record<string, unknown>;
    try {
      body = await readJsonBody(request, CONTROL_BODY_LIMIT_BYTES);
    } catch {
      return refusal(response, 400, "bad_request");
    }
    if (operation === "fault") return this.setFault(response, body);
    if (operation === "status") {
      return sendJson(response, 200, { faults: this.faults.active(), services: [...this.targets.keys()] });
    }
    const requestIdentifier = url.searchParams.get("requestIdentifier") ?? undefined;
    if (requestIdentifier !== undefined && !UUID.test(requestIdentifier)) return refusal(response, 400, "bad_request");
    sendJson(response, 200, { entries: this.log.read(requestIdentifier) });
  }

  private setFault(response: ServerResponse, body: Record<string, unknown>): void {
    if (validateAgainstContract(CONTRACT, "SetProxyFault", body).length > 0) return refusal(response, 400, "bad_request");
    this.faults.set(body.scenarioRunId as string, body.mode as ProxyFaultMode);
    response.statusCode = 204;
    response.end();
  }
}

/** Starts the proxy. It refuses to start if any target is not loopback or names a catalogue system (FR-029). */
export async function startProxy(options: ProxyOptions): Promise<RunningProxy> {
  if (!options.controlCredential.startsWith("MOCK-TOKEN-")) throw new Error("The proxy control credential must be a MOCK-TOKEN- credential.");
  const proxy = new Proxy(readProxyTargets(options.settings), options.controlCredential, options);
  const server = createServer((request, response) => {
    proxy.handle(request, response).catch(() => { if (!response.headersSent) refusal(response, 500, "internal"); else response.end(); });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port ?? options.settings.proxyPort, "127.0.0.1", resolve);
  });
  return {
    server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, faults: proxy.faults, log: proxy.log,
    close: () => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }),
  };
}
