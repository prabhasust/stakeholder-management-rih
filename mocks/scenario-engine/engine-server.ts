// The scenario engine's control API (contracts/scenario-engine.openapi.yaml): start, trigger, abandon, reset, status,
// log and report, on `node:http`, loopback only. Every operation except health needs the simulation control token (the
// run-bound MOCK-TOKEN- credential, tasks feedback 1 reading 2): none gets 401, any other mock credential gets 403.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import {
  BodyTooLargeError, OperationRateLimiter, readBearer, readJsonBody, sameCredential, sendJson,
} from "../shared/http-helpers";
import { validateAgainstContract } from "../shared/contract-loader";
import { assertSimulated, EnvironmentGuardError } from "./environment-guard";
import type { SimulationEnvironment } from "./local-environment";
import { RunConflictError, ScenarioRun, type PlayOptions } from "./run-controller";
import { ScenarioIdError, ScenarioNotFoundError, readScenarioFile } from "./scenario-file";
import { validateScenario } from "./scenario-validator";
import { ScenarioRefusal, type TimingMode, type TargetProfile } from "./types";

const CONTRACT = "specs/043-scenario-engine-and-simulation/contracts/scenario-engine.openapi.yaml";
const BODY_LIMIT_BYTES = 4096;
const RUN_ID = "[a-f0-9]{32}";

export interface EngineServerOptions extends Omit<PlayOptions, "timingMode" | "targetProfile"> {
  environment: SimulationEnvironment;
  /** Defaults to the environment's own control credential. */
  controlCredential?: string;
  /** Defaults to the scenarioEnginePort setting; 0 picks a free port. */
  port?: number;
  operationLimit?: number;
}

type Operation = "health" | "start" | "get-run" | "trigger" | "abandon" | "reset" | "log" | "report" | "probe-report";

const RUN_ROUTES: Array<{ method: string; suffix: string; operation: Operation }> = [
  { method: "GET", suffix: "", operation: "get-run" },
  { method: "POST", suffix: "/trigger", operation: "trigger" },
  { method: "POST", suffix: "/abandon", operation: "abandon" },
  { method: "POST", suffix: "/reset", operation: "reset" },
  { method: "GET", suffix: "/log", operation: "log" },
  { method: "GET", suffix: "/report", operation: "report" },
];

function routeOf(method: string, path: string): { operation: Operation; id?: string } | undefined {
  if (method === "GET" && path === "/v1/health") return { operation: "health" };
  if (method === "POST" && path === "/v1/scenario-runs") return { operation: "start" };
  const run = new RegExp(`^/v1/scenario-runs/(${RUN_ID})(/trigger|/abandon|/reset|/log|/report)?$`).exec(path);
  if (run) {
    const match = RUN_ROUTES.find((candidate) => candidate.method === method && candidate.suffix === (run[2] ?? ""));
    return match ? { operation: match.operation, id: run[1] } : undefined;
  }
  const probe = new RegExp(`^/v1/probe-reports/(${RUN_ID})$`).exec(path);
  return probe && method === "GET" ? { operation: "probe-report", id: probe[1] } : undefined;
}

function error(response: ServerResponse, status: number, category: string, extra: Record<string, unknown> = {}): void {
  sendJson(response, status, { category, retryable: false, ...extra });
}

/** A scenario refused before anything played: the rule, the step and field, and a message with no content in it. */
function refuse(response: ServerResponse, refusal: ScenarioRefusal): void {
  sendJson(response, 422, {
    category: "scenario_refused", retryable: false, rule: refusal.rule,
    ...(refusal.stepIndex === undefined ? {} : { stepIndex: refusal.stepIndex }),
    ...(refusal.field === undefined ? {} : { field: refusal.field }),
    message: refusal.message.slice(0, 300),
  });
}

class EngineApi {
  private readonly runs = new Map<string, ScenarioRun>();
  private readonly limiter: OperationRateLimiter;
  private readonly controlCredential: string;

  public constructor(private readonly options: EngineServerOptions) {
    this.limiter = new OperationRateLimiter(options.operationLimit ?? 100);
    this.controlCredential = options.controlCredential ?? options.environment.controlCredential;
  }

  public async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const path = (request.url ?? "/").split("?")[0];
    const route = routeOf(request.method ?? "GET", path);
    if (!route) { error(response, 404, "not_found"); return; }
    if (route.operation !== "health" && !this.authorised(request, response)) return;
    if (this.limiter.isLimited(route.operation)) {
      sendJson(response, 429, { category: "throttled", retryable: true, retryAfterSeconds: 60 }, { "retry-after": "60" });
      return;
    }
    let body: Record<string, unknown>;
    try {
      body = await readJsonBody(request, BODY_LIMIT_BYTES);
    } catch (failure) {
      error(response, 400, "bad_request", failure instanceof BodyTooLargeError ? { reason: "body-too-large" } : {});
      return;
    }
    try {
      await this.dispatch(route.operation, route.id, body, response);
    } catch (failure) {
      if (failure instanceof RunConflictError) error(response, 409, "conflict");
      else error(response, 500, "internal", { retryable: false });
    }
  }

  private authorised(request: IncomingMessage, response: ServerResponse): boolean {
    const credential = readBearer(request);
    if (!credential?.startsWith("MOCK-TOKEN-")) { error(response, 401, "unauthenticated"); return false; }
    if (!sameCredential(credential, this.controlCredential)) { error(response, 403, "forbidden"); return false; }
    return true;
  }

  private async dispatch(operation: Operation, id: string | undefined, body: Record<string, unknown>, response: ServerResponse): Promise<void> {
    if (operation === "health") return this.health(response);
    if (operation === "start") return this.start(body, response);
    if (operation === "probe-report") {
      const probeReport = id === undefined ? undefined : this.options.environment.probeReports.get(id);
      return probeReport ? sendJson(response, 200, probeReport) : error(response, 404, "not_found");
    }
    const run = id === undefined ? undefined : this.runs.get(id);
    if (!run) return error(response, 404, "not_found");
    switch (operation) {
      case "get-run": return sendJson(response, 200, run.status());
      case "log": return sendJson(response, 200, { runId: run.runId, entries: run.log() });
      case "report": return this.report(run, response);
      default: return this.act(operation, run, body, response);
    }
  }

  private health(response: ServerResponse): void {
    const components = ["scenario-engine", "government-side", "ring-fence-probe", "test-only-target"].map((name) => ({ name, ready: true }));
    sendJson(response, 200, { ready: true, components });
  }

  private report(run: ScenarioRun, response: ServerResponse): void {
    if (!["finished", "abandoned", "stopped", "reset"].includes(run.status().state)) return error(response, 409, "conflict");
    sendJson(response, 200, run.report());
  }

  private async act(operation: Operation, run: ScenarioRun, body: Record<string, unknown>, response: ServerResponse): Promise<void> {
    if (Object.keys(body).length > 0) return error(response, 400, "bad_request");
    if (operation === "trigger") { await run.trigger(); return sendJson(response, 200, run.status()); }
    if (operation === "abandon") { await run.abandon(); return sendJson(response, 200, run.status()); }
    await run.reset();
    response.statusCode = 204;
    response.end();
  }

  private async start(body: Record<string, unknown>, response: ServerResponse): Promise<void> {
    if (validateAgainstContract(CONTRACT, "StartRun", body).length > 0) return error(response, 400, "bad_request");
    // The environment mode is checked before the file is read: a refused mode creates nothing and contacts nothing.
    try {
      assertSimulated(body.environmentMode as string, body.timingMode as string | undefined);
    } catch (failure) {
      if (!(failure instanceof EnvironmentGuardError)) throw failure;
      return sendJson(response, 422, {
        category: "environment_mode_refused", retryable: false, rule: "environment-mode-refused", message: failure.message,
      });
    }
    let scenario;
    try {
      scenario = validateScenario(readScenarioFile(body.scenarioId as string, this.options.scenarioRoot), this.options.context);
    } catch (failure) {
      if (failure instanceof ScenarioIdError) return error(response, 400, "bad_request");
      if (failure instanceof ScenarioNotFoundError) return error(response, 404, "not_found");
      if (failure instanceof ScenarioRefusal) return refuse(response, failure);
      throw failure;
    }
    const { environment, today, clock, context, replyTimeoutMs } = this.options;
    const run = ScenarioRun.create(environment, body.scenarioId as string, scenario, {
      today, clock, context, replyTimeoutMs,
      timingMode: body.timingMode as TimingMode | undefined,
      targetProfile: (body.targetProfile as TargetProfile | undefined) ?? "local",
    });
    this.runs.set(run.runId, run);
    await run.start();
    sendJson(response, 201, run.status());
  }
}

/** Starts the engine. A second engine on the same port refuses to start and names the port (CHK031). */
export function startEngineServer(options: EngineServerOptions): Promise<Server> {
  const api = new EngineApi(options);
  const server = createServer((request, response) => { void api.handle(request, response); });
  const port = options.port ?? options.environment.settings.scenarioEnginePort;
  return new Promise((resolve, reject) => {
    server.once("error", (failure: NodeJS.ErrnoException) => {
      reject(failure.code === "EADDRINUSE" ? new Error(`Port ${port} is already in use, so this scenario engine will not start.`) : failure);
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}
