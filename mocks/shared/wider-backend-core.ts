// What the warehouse, database and reporting mocks (F-042) share: the TLS listener on loopback, the identity check WM-01,
// the run's fault mode, the request log and the mock's own `/_srih/` pages. Each mock adds its routes and its rules.
// Test code only, never deployed (T-SEC-01). One call goes:
//   find the route -> WM-01 who is asking (401 or 403) -> WM-02 record what was received, before any validation ->
//   the run's fault -> the shape of the request (400) -> the mock's own rule -> reply.
import { readFileSync } from "node:fs";
import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from "node:http";
import { createServer } from "node:https";
import type { AddressInfo } from "node:net";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { BodyTooLargeError, readRawBody } from "./http-helpers";
import { verifyMockToken } from "./mock-token-verifier";
import { resolveRequestIdentifier } from "./request-log";
import type { MockRun, MockRunManager } from "./run-manager";
import type { WiderIdentity } from "./wider-identity";

/** The 10,000 ms of `slow` and the Retry-After of `throttled` are F-002's; a test may shorten both. */
export const DEFAULT_SLOW_DELAY_MILLISECONDS = 10_000;
export const DEFAULT_RETRY_AFTER_SECONDS = 30;
/** The persona every wider-backend run is made for; the person of a call is the token's `oid`, never this persona. */
const RUN_PERSONA = "MOCK-TEST-PERSONA";

export interface WiderRoute {
  method: "GET" | "POST";
  pattern: RegExp;
  operationId: string;
}

export interface WiderReply {
  status: number;
  headers?: Record<string, string>;
  body: unknown;
}

export interface WiderCall {
  route: WiderRoute;
  params: Record<string, string>;
  query: URLSearchParams;
  headers: IncomingHttpHeaders;
  /** The parsed JSON body; undefined when there is none, it is too large or it is not JSON (`bodyProblem` says which). */
  body: unknown;
  bodyProblem?: "too_large" | "not_json";
  /** The caller's `x-ms-client-request-id` when it is a UUID v4, otherwise one made here. */
  requestIdentifier: string;
  requestIdentifierSent: boolean;
  /** The token's `oid`, a seeded hub user. */
  oid: string;
}

/** What WM-02 records about one call: names and ids, never a value. */
export interface ReceivedRecord {
  rowIds: string[];
  fields: Array<{ name: string; dataClass: string }>;
  /** A row or field the mock flags (WM-03, WM-04, DB-01 ...): `rowId` or `fieldName`, and the flag. */
  flags: Array<{ rowId?: string; fieldName?: string; flag: string }>;
}

export interface WiderLogEntry extends ReceivedRecord {
  sequence: number;
  requestIdentifier: string;
  operation: string;
  oid: string;
  status: number;
  faultMode: string;
}

/** What every mock's per-run state has in common. */
export interface WiderRunState {
  readonly log: WiderLogEntry[];
}

export interface WiderMockDefinition<State extends WiderRunState> {
  /** `warehouse`, `database` or `reporting`: the last part of the audience and of the problem types. */
  name: "warehouse" | "database" | "reporting";
  seedName: string;
  audience: string;
  routes: readonly WiderRoute[];
  maxBodyBytes: number;
  /** Reads the seed, which refuses another pack version (T-SEED-03), and builds this run's state. */
  makeState(simulationNow: Date): State;
  /** WM-02: what the call carries, before any validation. */
  observe(call: WiderCall, state: State): ReceivedRecord;
  /** Why the request is malformed, or nothing (400). Names only, never a value. A mock with its own problem types names one. */
  whyMalformed(call: WiderCall, state: State): string | { type: string; detail: string } | undefined;
  /** The mock's rule for a well-formed call, with the run's `duplicate` and `bad_data` modes applied. */
  answer(call: WiderCall, state: State, run: MockRun): WiderReply | Promise<WiderReply>;
  describe(): unknown;
  /** The mock's own part of `/_srih/status`. */
  statusOf(state: State): Record<string, unknown>;
}

export interface ListeningWiderMock {
  url: string;
  certificatePem: string;
  close(): Promise<void>;
}

export interface WiderMockOptions {
  manager: MockRunManager;
  identity: WiderIdentity;
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

export interface WiderMock<State extends WiderRunState> {
  /** Makes a run from the seed; throws when the seed is not at the pack's version. */
  createRun(simulationNow?: Date): { runId: string; runCredential: string };
  /** Returns the run to its seed state with an empty log (SIM-MCK-06). */
  resetRun(runId: string): boolean;
  hasRun(runId: string): boolean;
  stateOf(runId: string): State | undefined;
  /** The routes served, as `METHOD /path-pattern`; nothing else is (T-MCK-01). */
  routeNames(): string[];
  listen(port: number): Promise<ListeningWiderMock>;
  describe(): unknown;
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** An error reply in the contracts' Problem format: `urn:srih:mock:<name>:<type>`, a title, the status and a detail. */
export function problem(name: string, type: string, status: number, title: string, detail: string, correlationId?: string, headers?: Record<string, string>): WiderReply {
  return { status, headers: { "content-type": "application/problem+json", ...headers }, body: { type: `urn:srih:mock:${name}:${type}`, title, status, detail, ...(correlationId ? { correlationId } : {}) } };
}

function send(response: ServerResponse, reply: WiderReply): void {
  response.writeHead(reply.status, { "content-type": "application/json", "x-simulated-data": "SIMULATED DATA", ...reply.headers });
  response.end(typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body));
}

const sleep = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** The `bad_data` body: a string that is not JSON, as FAULT-SYS-0nn-MALFORMED holds. */
export const MALFORMED_BODY = '{"unfinished": [1, 2';

export function createWiderMock<State extends WiderRunState>(definition: WiderMockDefinition<State>, options: WiderMockOptions): WiderMock<State> {
  const { manager, identity } = options;
  const slowDelay = options.slowDelayMilliseconds ?? DEFAULT_SLOW_DELAY_MILLISECONDS;
  const retryAfter = options.retryAfterSeconds ?? DEFAULT_RETRY_AFTER_SECONDS;
  const { name } = definition;
  manager.registerStateFactory(definition.seedName, (_seed, simulationNow) => definition.makeState(simulationNow));
  const stateOf = (runId: string): State | undefined => manager.getBackendState<State>(runId);

  /** The run a call belongs to: the one named by `x-srih-mock-run`, or the only run of this seed when none is named. */
  function runFor(headers: IncomingHttpHeaders): MockRun | undefined {
    const ours = manager.runIds().map((id) => manager.getRun(id)).filter((run): run is MockRun => run?.seedName === definition.seedName);
    const named = headers["x-srih-mock-run"];
    const credential = Array.isArray(named) ? named[0] : named;
    if (credential === undefined) return ours.length === 1 ? ours[0] : undefined;
    return ours.find((run) => manager.isCredentialAccepted(run.runId, credential));
  }

  /** WM-01. Returns the person's id, or the refusal. */
  function whoIsAsking(headers: IncomingHttpHeaders, requestId: string): { oid: string } | WiderReply {
    const token = /^Bearer (.+)$/.exec(headers.authorization ?? "")?.[1];
    const refuse = (detail: string) => problem(name, "not_signed_in", 401, "Not signed in", detail, requestId);
    if (!token) return refuse("A bearer token is required.");
    let claims: Record<string, unknown>;
    try {
      claims = verifyMockToken(token, identity.trust());
    } catch {
      return refuse("The token was not accepted.");
    }
    if (claims.aud !== definition.audience || typeof claims.oid !== "string") return refuse("The token is not for this target.");
    const user = seededUsers().find((candidate) => candidate.hubUserId === claims.oid);
    if (!user) return refuse("The token is not for a seeded person.");
    if (user.roles.length === 0) return problem(name, "forbidden", 403, "Forbidden", "This person holds no hub role.", requestId);
    return { oid: user.hubUserId };
  }

  async function handleVendor(request: IncomingMessage, url: URL): Promise<WiderReply> {
    const route = definition.routes.find((candidate) => candidate.method === request.method && candidate.pattern.test(url.pathname));
    if (!route) return problem(name, "not_found", 404, "Not found", "There is no such address.");
    const sent = request.headers["x-ms-client-request-id"];
    const requestIdentifier = resolveRequestIdentifier(sent);
    const requestIdentifierSent = typeof sent === "string" && UUID_V4.test(sent);

    const run = runFor(request.headers);
    const state = run ? stateOf(run.runId) : undefined;
    if (!run || !state) return problem(name, "not_signed_in", 401, "Not signed in", "The run credential is missing or unknown.", requestIdentifier);
    const person = whoIsAsking(request.headers, requestIdentifier);
    if ("status" in person) return person;

    let body: unknown;
    let bodyProblem: WiderCall["bodyProblem"];
    if (request.method === "POST") {
      try {
        body = JSON.parse((await readRawBody(request, definition.maxBodyBytes)).toString("utf8"));
      } catch (error) {
        bodyProblem = error instanceof BodyTooLargeError ? "too_large" : "not_json";
      }
    }
    const call: WiderCall = {
      route, params: { ...route.pattern.exec(url.pathname)!.groups }, query: url.searchParams, headers: request.headers,
      body, bodyProblem, requestIdentifier, requestIdentifierSent, oid: person.oid,
    };

    // WM-02: recorded before the call is validated, and before any wait, as a real service has received it by then.
    const received = definition.observe(call, state);
    const reply = await replyFor(call, state, run, requestIdentifier);
    state.log.push({
      sequence: state.log.length + 1, requestIdentifier, operation: route.operationId, oid: person.oid, status: reply.status,
      faultMode: run.faultMode, ...received,
    });
    manager.recordRequest(run.runId, {
      requestIdentifier, fieldNames: received.fields.map((field) => field.name), dataClasses: [...new Set(received.fields.map((field) => field.dataClass))],
      outcome: String(reply.status), origin: "hub",
    });
    return reply;
  }

  async function replyFor(call: WiderCall, state: State, run: MockRun, requestId: string): Promise<WiderReply> {
    if (run.faultMode === "down") return problem(name, "unavailable", 503, "Unavailable", "The mock is down.", requestId);
    if (run.faultMode === "throttled") {
      return problem(name, "throttled", 429, "Throttled", "Too many requests.", requestId, { "retry-after": String(retryAfter) });
    }
    if (run.faultMode === "slow") await sleep(slowDelay);
    if (!call.requestIdentifierSent) return problem(name, "bad_request", 400, "Bad request", "x-ms-client-request-id is missing or is not a UUID v4.", requestId);
    if (call.bodyProblem === "too_large") return problem(name, "bad_request", 400, "Bad request", "The body is too large.", requestId);
    const malformed = definition.whyMalformed(call, state);
    if (malformed) {
      return typeof malformed === "string"
        ? problem(name, "bad_request", 400, "Bad request", malformed, requestId)
        : problem(name, malformed.type, 400, "Bad request", malformed.detail, requestId);
    }
    if (run.faultMode === "bad_data") return { status: 502, headers: { "content-type": "application/json" }, body: MALFORMED_BODY };
    return definition.answer(call, state, run);
  }

  /** The mock's own routes under `/_srih/`; the real service has none of them, and no connector calls them. */
  function handleControl(request: IncomingMessage, url: URL): WiderReply {
    const run = runFor(request.headers);
    if (request.method === "GET" && url.pathname === "/_srih/description") return { status: 200, body: definition.describe() };
    if (request.method === "GET" && url.pathname === "/_srih/health") {
      return run?.faultMode === "down" ? problem(name, "unavailable", 503, "Unavailable", "The mock is down.") : { status: 200, body: { status: "ok" } };
    }
    const state = run ? stateOf(run.runId) : undefined;
    if (request.method === "GET" && url.pathname === "/_srih/status") {
      if (!run || !state) return problem(name, "not_signed_in", 401, "Not signed in", "The run credential is missing or unknown.");
      return {
        status: 200,
        body: { marker: "SIMULATED DATA", runId: run.runId, faultMode: run.faultMode, seedName: definition.seedName, requests: state.log.map((entry) => ({ ...entry })), ...definition.statusOf(state) },
      };
    }
    return problem(name, "not_found", 404, "Not found", "There is no such address.");
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    send(response, url.pathname.startsWith("/_srih/") ? handleControl(request, url) : await handleVendor(request, url));
  }

  async function listen(port: number): Promise<ListeningWiderMock> {
    // The shared local certificate: made under .local/ if missing, never committed.
    const files = createLocalCertificate();
    const certificatePem = readFileSync(files.certificatePath, "utf8");
    const server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem, minVersion: "TLSv1.2" }, (request, response) => {
      void handle(request, response).catch(() => {
        if (!response.headersSent) send(response, problem(name, "unavailable", 500, "Mock error", "The mock could not answer."));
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
      definition.makeState(simulationNow); // the seed is checked first, so a seed of another pack version stops the start
      const run = manager.create(RUN_PERSONA, definition.seedName, simulationNow);
      return { runId: run.runId, runCredential: run.credential.credential };
    },
    resetRun(runId) {
      const run = manager.getRun(runId);
      return run && stateOf(runId) ? manager.reset(runId, run.personaId) : false;
    },
    hasRun: (runId) => stateOf(runId) !== undefined,
    stateOf,
    routeNames: () => definition.routes.map((route) => `${route.method} ${route.pattern.source}`),
    listen,
    describe: () => definition.describe(),
  };
}
