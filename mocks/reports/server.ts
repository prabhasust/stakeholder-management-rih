// The reports mock: stands in for the part of the Power BI REST interface CON-10 uses (SYS-008; FR-038 to FR-041;
// mocks/reports/SPEC.md). Test code, never deployed (SIM-MCK-18). Over TLS 1.2 or higher on loopback, 127.0.0.1:3449 by
// default (DEC-F027-14), with the shared local certificate.
//
// One call goes: find the route -> run credential and the viewer's token (RPT-01) -> the operation, for that viewer's
// row rules, unless a fault is switched on (RPT-11) -> log it by id, name and class only (RPT-09, RPT-10) -> reply.
import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { readRawBody } from "../shared/http-helpers";
import { verifyMockToken } from "../shared/mock-token-verifier";
import { callerRequestIdentifier, type MockRequestLogEntry } from "../shared/request-log";
import type { MockRun, MockRunManager } from "../shared/run-manager";
import { describeReportsMock } from "./description";
import {
  DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, replyForFault, vendorError, withDuplicatedRow, type MockReply,
} from "./faults";
import { addressesTheReport, answerVendorCall, receivedFields, tableOfBody, vendorRoutes, type VendorCall } from "./queries";
import { REFRESH_STATUS_PATH, setRefreshStatus } from "./refresh";
import { loadReportsSeed, ReportsRunState, SEED_NAME, type ReportsRequestEntry } from "./run-state";
import { REPORTS_AUDIENCE, type ReportsIdentity } from "./tokens";

export const DEFAULT_REPORTS_MOCK_PORT = 3449;
/** The persona every reports run is made for; the viewer of a call is the token's user, never this persona. */
const RUN_PERSONA = "MOCK-TEST-PERSONA";
const DEFAULT_ROW_CAP = 100_000;
const MAX_BODY_BYTES = 16_384;

export interface ReportsMockOptions {
  manager: MockRunManager;
  /** Who signs the viewers' tokens, and so what the mock trusts (RPT-01). */
  identity: ReportsIdentity;
  /** Where the seed is read from; a test gives a temporary copy. */
  seedsFolder?: string;
  /** RPT-07: a query that gives more rows than this is refused. */
  rowCap?: number;
  /** RPT-11: how long `slow` waits, and the Retry-After that `throttled` sends. */
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

export interface ReportsStatusView {
  runId: string;
  faultMode: string;
  requests: ReportsRequestEntry[];
}

export interface ListeningReportsMock {
  url: string;
  certificatePem: string;
  close(): Promise<void>;
}

export interface ReportsMock {
  /** Makes a run from the seed; throws when the seed is not at the pack's version (RPT-12). */
  createRun(simulationNow?: Date): { runId: string; runCredential: string };
  /** Returns the run to its seed state with empty logs (SIM-MCK-06). */
  resetRun(runId: string): boolean;
  hasRun(runId: string): boolean;
  listen(port: number): Promise<ListeningReportsMock>;
  /** The vendor operations served, as `METHOD /path`: the contract's own paths. */
  vendorRoutes(): string[];
  statusView(runId: string): ReportsStatusView;
  /** RPT-10: every call's field names and classes, in F-002's request-log shape. */
  fieldLog(runId: string): MockRequestLogEntry[];
}

function send(response: ServerResponse, reply: MockReply): void {
  response.writeHead(reply.status, { "content-type": "application/json", ...reply.headers });
  response.end(JSON.stringify(reply.body));
}

function headerOf(request: IncomingMessage, name: string): string | undefined {
  const value = request.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

/** The body as parsed JSON, or undefined when there is none, it is too large or it is not JSON. */
async function jsonBody(request: IncomingMessage): Promise<unknown> {
  try {
    return JSON.parse((await readRawBody(request, MAX_BODY_BYTES)).toString("utf8"));
  } catch {
    return undefined;
  }
}

export function createReportsMock(options: ReportsMockOptions): ReportsMock {
  const { manager, identity } = options;
  const rowCap = options.rowCap ?? DEFAULT_ROW_CAP;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfterSeconds = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  const routes = vendorRoutes();
  manager.registerStateFactory(SEED_NAME, (_seed, simulationNow) => new ReportsRunState(loadReportsSeed(options.seedsFolder), simulationNow));

  const stateOf = (runId: string): ReportsRunState | undefined => manager.getBackendState<ReportsRunState>(runId);

  /**
   * The run whose credential the caller sent; none for a missing or unknown one. A run of this seed that the scenario
   * engine made through mock control counts too, so its `fault.set` reaches the calls made with its credential.
   */
  function runFor(request: IncomingMessage): MockRun | undefined {
    const credential = headerOf(request, "x-srih-mock-run");
    if (!credential) return undefined;
    const runId = manager.runIds().find((id) => manager.getRun(id)?.seedName === SEED_NAME && manager.isCredentialAccepted(id, credential));
    return runId ? manager.getRun(runId) : undefined;
  }

  /** The viewer the token names, or undefined when it is not a mock token of this identity for this audience. */
  function viewerOf(request: IncomingMessage): { id: string; groupIds: string[] } | undefined {
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? "")?.[1];
    if (!token) return undefined;
    try {
      const claims = verifyMockToken(token, identity.trust());
      if (claims.aud !== REPORTS_AUDIENCE || typeof claims.oid !== "string" || !Array.isArray(claims.groups)) return undefined;
      return { id: claims.oid, groupIds: claims.groups.map(String) };
    } catch {
      return undefined;
    }
  }

  /** RPT-09 and RPT-10: ids, names, classes and a count; never a value the call or the reply carried. */
  function remember(call: VendorCall, run: MockRun, state: ReportsRunState, viewerId: string, reply: MockReply): void {
    const requestId = callerRequestIdentifier(call.headers);
    const outcome = String(reply.status);
    const fields = { requestIdentifier: requestId, ...receivedFields(call), outcome, origin: "hub" as const };
    state.log({
      at: run.time.now().toISOString(), viewerId, requestId, operation: call.route.operationId,
      report: addressesTheReport(call, state) ? state.report.reportId : "unknown",
      table: tableOfBody(call) ?? null, outcome, rowCount: reply.rowCount ?? 0, faultMode: run.faultMode,
    }, { ...fields, runId: run.runId });
    manager.recordRequest(run.runId, fields);
  }

  /** The operation's reply for this viewer, changed or replaced by the run's fault. */
  function replyUnderFault(call: VendorCall, run: MockRun, state: ReportsRunState, groupIds: string[]): MockReply {
    const fault = replyForFault({ mode: run.faultMode, operationId: call.route.operationId, table: tableOfBody(call), retryAfterSeconds });
    if (fault) return fault;
    const reply = answerVendorCall(call, state, groupIds, rowCap);
    return run.faultMode === "duplicate" && reply.status === 200 ? withDuplicatedRow(reply) : reply;
  }

  async function answerVendorRequest(request: IncomingMessage, url: URL): Promise<MockReply> {
    const route = routes.find((candidate) => candidate.method === request.method && candidate.pattern.test(url.pathname));
    if (!route) return vendorError(404, "NotFound", "There is no such address.");
    const run = runFor(request);
    const state = run ? stateOf(run.runId) : undefined;
    if (!run || !state) return vendorError(401, "Unauthorized", "The run credential is missing or was not issued by this mock.");

    const call: VendorCall = {
      route,
      ids: { ...route.pattern.exec(url.pathname)!.groups },
      query: url.searchParams,
      headers: request.headers,
      body: request.method === "POST" ? await jsonBody(request) : undefined,
    };
    const viewer = viewerOf(request);
    const reply = viewer
      ? replyUnderFault(call, run, state, viewer.groupIds)
      : vendorError(401, "Unauthorized", "The access token is missing or not accepted.");
    remember(call, run, state, viewer?.id ?? "unknown", reply);
    // The call is recorded before the wait, as a real service has received it before it is slow to answer.
    if (run.faultMode === "slow") await new Promise((resolve) => setTimeout(resolve, slowDelay));
    return reply;
  }

  function statusView(runId: string): ReportsStatusView {
    return { runId, faultMode: manager.getRun(runId)?.faultMode ?? "none", requests: (stateOf(runId)?.requests ?? []).map((entry) => ({ ...entry })) };
  }

  /** The mock's own routes under `/_srih/`; the real service has none of them. */
  async function answerMockRequest(request: IncomingMessage, url: URL): Promise<MockReply> {
    const run = runFor(request);
    if (request.method === "GET" && url.pathname === "/_srih/description") {
      return { status: 200, body: describeReportsMock(loadReportsSeed(options.seedsFolder).rowRules) };
    }
    if (request.method === "GET" && url.pathname === "/_srih/health") {
      // Ready when it listens; a run that is down says so, as the real service would be unreachable. Reads no row.
      return run?.faultMode === "down" ? vendorError(503, "ServiceUnavailable", "The reports mock is down.") : { status: 200, body: { status: "ok" } };
    }
    if (request.method === "GET" && url.pathname === "/_srih/status") {
      return run ? { status: 200, body: statusView(run.runId) } : vendorError(401, "Unauthorized", "The run credential is missing.");
    }
    const refreshRunId = REFRESH_STATUS_PATH.exec(url.pathname)?.[1];
    if (request.method === "PUT" && refreshRunId !== undefined) {
      if (!run) return vendorError(401, "Unauthorized", "The run credential is missing.");
      // A credential changes its own run only.
      if (refreshRunId !== run.runId) return vendorError(404, "NotFound", "There is no such run.");
      return setRefreshStatus(stateOf(run.runId)!, await jsonBody(request));
    }
    return vendorError(404, "NotFound", "There is no such address.");
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const answer = url.pathname.startsWith("/_srih/") ? answerMockRequest : answerVendorRequest;
    send(response, await answer(request, url));
  }

  async function listen(port: number): Promise<ListeningReportsMock> {
    // The shared local certificate: made under .local/ if missing, never committed.
    const files = createLocalCertificate();
    const certificatePem = readFileSync(files.certificatePath, "utf8");
    const server: Server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem, minVersion: "TLSv1.2" }, (request, response) => {
      void handle(request, response).catch(() => {
        if (!response.headersSent) send(response, vendorError(500, "InternalError", "The reports mock failed."));
      });
    });
    // A client that offers only an old TLS version, or plain HTTP, fails the handshake; that is the refusal.
    server.on("tlsClientError", () => undefined);
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", resolve);
    });
    const { port: boundPort } = server.address() as AddressInfo;
    return {
      url: `https://127.0.0.1:${boundPort}`,
      certificatePem,
      close: () => new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
    };
  }

  return {
    createRun(simulationNow = new Date()) {
      // The seed is checked first, so a seed of another pack version stops the start (RPT-12, SYN-SEED-04).
      loadReportsSeed(options.seedsFolder);
      const run = manager.create(RUN_PERSONA, SEED_NAME, simulationNow);
      return { runId: run.runId, runCredential: run.credential.credential };
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run && stateOf(runId) ? manager.reset(runId, run.personaId) : false;
    },
    hasRun: (runId) => stateOf(runId) !== undefined,
    listen,
    vendorRoutes: () => routes.map((route) => `${route.method} ${route.path}`),
    statusView,
    fieldLog: (runId) => structuredClone(stateOf(runId)?.fieldLog ?? []),
  };
}
