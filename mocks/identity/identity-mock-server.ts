// The identity mock server (FR-020, FR-021, FR-022, NFR-002): stands in for Entra ID sign-in and the Graph directory
// reads, over HTTPS with TLS 1.2 or higher. Every route is under /runs/{runId}/ and the runs come from the shared
// F-002 run manager, so the same fault, reset and credential rules apply as for every other mock.
// Test code only: nothing outside mocks/ and tests/ imports this folder (NFR-INT-10).
import { createServer, type Server } from "node:https";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { authoriseControl } from "./control-auth";
import { applyFault, type OperationFamily } from "./faults";
import { applyDirectoryChangeRoute } from "./directory-change-route";
import { getUserAccount, listGroupMembers, listGroups, listUsers } from "./graph-routes";
import { registerIdentityIntake } from "./identity-engine-intake";
import { readIdentitySeed, type IdentitySeed, type TenantKey } from "./identity-seed";
import { IdentityRunState } from "./identity-run-state";
import type { IdentityMockSettings } from "./identity-settings";
import { getOpenIdConfiguration, getSigningKeys, redeemToken, signOut } from "./oidc-routes";
import { RequestContext } from "./request-context";
import { showSignInPage, submitSignIn } from "./sign-in-page";
import { getIdentityMockStatus } from "./status-route";
import { issueTestToken } from "./test-token-routes";

export interface IdentityMockServer {
  server: Server;
  /** Tests and the local start say which address callers use, so issuers and links carry it. */
  setBaseUrl(baseUrl: string): void;
  /** The run's state, for tests that change data or read what a reset restored. */
  stateFor(runId: string): IdentityRunState;
}

const RUN = "([-A-Za-z0-9]{1,128})";
const TENANT_KEYS: readonly string[] = ["evo-sim", "gov-sim"];

interface Route {
  method: "GET" | "POST";
  pattern: RegExp;
  operationId: string;
  family: OperationFamily;
  handle: (context: RequestContext, match: RegExpExecArray) => void | Promise<void>;
}

const tenantOf = (match: RegExpExecArray) => match[2] as TenantKey;

const ROUTES: readonly Route[] = [
  { method: "GET", pattern: new RegExp(`^/runs/${RUN}/([^/]+)/v2\\.0/\\.well-known/openid-configuration$`), operationId: "getOpenIdConfiguration", family: "oauth", handle: (c, m) => getOpenIdConfiguration(c, tenantOf(m)) },
  { method: "GET", pattern: new RegExp(`^/runs/${RUN}/([^/]+)/discovery/v2\\.0/keys$`), operationId: "getSigningKeys", family: "oauth", handle: (c, m) => getSigningKeys(c, tenantOf(m)) },
  { method: "GET", pattern: new RegExp(`^/runs/${RUN}/([^/]+)/oauth2/v2\\.0/authorize$`), operationId: "showSignInPage", family: "oauth", handle: (c, m) => showSignInPage(c, tenantOf(m)) },
  { method: "POST", pattern: new RegExp(`^/runs/${RUN}/([^/]+)/oauth2/v2\\.0/authorize$`), operationId: "submitSignIn", family: "oauth", handle: (c, m) => submitSignIn(c, tenantOf(m)) },
  { method: "POST", pattern: new RegExp(`^/runs/${RUN}/([^/]+)/oauth2/v2\\.0/token$`), operationId: "redeemToken", family: "oauth", handle: (c, m) => redeemToken(c, tenantOf(m)) },
  { method: "GET", pattern: new RegExp(`^/runs/${RUN}/([^/]+)/oauth2/v2\\.0/logout$`), operationId: "signOut", family: "oauth", handle: (c, m) => signOut(c, tenantOf(m)) },
  { method: "GET", pattern: new RegExp(`^/runs/${RUN}/graph/v1\\.0/users$`), operationId: "listUsers", family: "graph", handle: (c) => listUsers(c) },
  { method: "GET", pattern: new RegExp(`^/runs/${RUN}/graph/v1\\.0/groups$`), operationId: "listGroups", family: "graph", handle: (c) => listGroups(c) },
  { method: "GET", pattern: new RegExp(`^/runs/${RUN}/graph/v1\\.0/groups/([^/]+)/members$`), operationId: "listGroupMembers", family: "graph", handle: (c, m) => listGroupMembers(c, m[2]) },
  { method: "GET", pattern: new RegExp(`^/runs/${RUN}/graph/v1\\.0/users/([^/]+)$`), operationId: "getUserAccount", family: "graph", handle: (c, m) => getUserAccount(c, m[2]) },
  { method: "POST", pattern: new RegExp(`^/runs/${RUN}/test-tokens$`), operationId: "issueTestToken", family: "control", handle: (c) => issueTestToken(c) },
  // F-009: answered by dispatch itself, with its own credential check and problem body (directory-change-route.ts).
  { method: "POST", pattern: new RegExp(`^/runs/${RUN}/directory-changes$`), operationId: "applyDirectoryChange", family: "control", handle: () => undefined },
  { method: "GET", pattern: new RegExp(`^/runs/${RUN}/status$`), operationId: "getIdentityMockStatus", family: "control", handle: () => undefined },
];

/** Starts nothing: returns the server for the caller to listen on. Throws IdentitySeedError for a seed that fails its checks. */
export function createIdentityMockServer(settings: IdentityMockSettings): IdentityMockServer {
  // Read once, here, so a bad seed stops the start and the mock never reports ready (FR-024).
  const seed: IdentitySeed = readIdentitySeed(settings.seedPath, settings.seedChecks);
  const { manager } = settings;
  const states = new Map<string, IdentityRunState>();
  let explicitBaseUrl: string | undefined;

  const stateFor = (runId: string): IdentityRunState => {
    if (!manager.getRun(runId)) {
      states.delete(runId);
      throw new Error(`There is no run named ${runId}.`);
    }
    let state = states.get(runId);
    if (!state) {
      state = new IdentityRunState(seed, settings.now);
      states.set(runId, state);
    }
    return state;
  };
  // A run going back to its seed rebuilds this mock's state too: data, codes, sessions, log and keys (SIM-MCK-06).
  manager.onReset((runId) => states.get(runId)?.reset());
  if (manager.getRun("default")) stateFor("default");
  // F-009: the engine's `identity.change` steps reach this run state through mock-control (F-043 intake).
  registerIdentityIntake(manager.intakeRegistry, {
    stateFor,
    changeRecordsPath: settings.changeRecordsPath,
    changeRecordsChecks: settings.changeRecordsChecks,
  });

  const server = createServer({ cert: settings.tls.cert, key: settings.tls.key, minVersion: "TLSv1.2" }, (request, response) => {
    void route(request, response).catch(() => {
      if (!response.headersSent) {
        response.statusCode = 500;
        response.setHeader("content-type", "application/json");
      }
      response.end(JSON.stringify({ error: "server_error" }));
    });
  });

  const baseUrl = () => explicitBaseUrl ?? `https://127.0.0.1:${(server.address() as AddressInfo).port}`;

  async function route(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    if (allowBrowserOrigin(request, response, url)) return;
    for (const candidate of ROUTES) {
      const match = candidate.method === request.method ? candidate.pattern.exec(url.pathname) : null;
      if (match) return dispatch(candidate, match, request, response, url);
    }
    sendUnknown(response, "control");
  }

  // The sign-in client in the browser reads the discovery, keys and token endpoints from the web app's origin, as it
  // does with Entra ID, which allows it. The mock allows the registered redirect addresses' origins and no other, and
  // only on the sign-in (OAuth) paths: the directory and control paths are never for a browser (SIM-DIR-01).
  // Returns true when it has answered a preflight request.
  const allowedOrigins = new Set(settings.redirectUris.map((address) => new URL(address).origin));
  function allowBrowserOrigin(request: IncomingMessage, response: ServerResponse, url: URL): boolean {
    const origin = request.headers.origin;
    if (!origin || !allowedOrigins.has(origin) || !/^\/runs\/[^/]+\/[^/]+\/(v2\.0|discovery|oauth2)\//.test(url.pathname)) return false;
    response.setHeader("access-control-allow-origin", origin);
    response.setHeader("vary", "Origin");
    // So the sign-in client can read how long to wait after a 429 (Entra ID sends the header too).
    response.setHeader("access-control-expose-headers", "Retry-After");
    if (request.method !== "OPTIONS") return false;
    response.setHeader("access-control-allow-methods", "GET, POST");
    response.setHeader("access-control-allow-headers", "content-type");
    response.statusCode = 204;
    response.end();
    return true;
  }

  async function dispatch(candidate: Route, match: RegExpExecArray, request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> {
    const runId = match[1];
    const run = manager.getRun(runId);
    const hasTenant = candidate.family === "oauth";
    // An unknown run or tenant is answered in the error shape of the operation, never with a stack or a path.
    if (!run || (hasTenant && !TENANT_KEYS.includes(match[2]))) return sendUnknown(response, candidate.family);

    const context = new RequestContext(request, response, url, runId, stateFor(runId), settings, baseUrl(), candidate.operationId);
    // The change route is test control, like the status page: a fault mode set for CON-01's reads does not block it,
    // and it checks the mock-control credential itself so a refusal has the contract's problem body.
    if (candidate.operationId === "applyDirectoryChange") return applyDirectoryChangeRoute(context, manager);
    if (candidate.operationId !== "getIdentityMockStatus" && (await applyFault(context, candidate.family, run.faultMode))) return;
    if (candidate.family === "control" && !authoriseControl(context, manager)) return;
    if (candidate.operationId === "getIdentityMockStatus") return getIdentityMockStatus(context, manager);
    await candidate.handle(context, match);
  }

  return {
    server,
    setBaseUrl: (value) => { explicitBaseUrl = value; },
    stateFor,
  };
}

function sendUnknown(response: ServerResponse, family: OperationFamily): void {
  const now = new Date().toISOString();
  response.statusCode = 404;
  response.setHeader("content-type", "application/json");
  if (family === "oauth") {
    response.end(JSON.stringify({ error: "invalid_request", error_description: "The run or tenant is not known.", error_codes: [90002], timestamp: now, trace_id: "none", correlation_id: "none" }));
  } else if (family === "graph") {
    response.end(JSON.stringify({ error: { code: "Request_ResourceNotFound", message: "The run is not known.", innerError: { date: now, "request-id": "none" } } }));
  } else {
    response.end(JSON.stringify({ category: "not_found", retryable: false }));
  }
}
