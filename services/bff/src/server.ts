// The backend server on `node:https`, TLS 1.2 or higher (FR-005, FR-006, NFR-002).
// Every request to /api/* goes through the same steps, and the first failure ends it with no hub data:
//   1 request identifier  2 rate limit  3 input limits  4 token checks (auth-decision.ts)
//   5 F-006 request validation (no body where the route takes none; at most 4,000 characters of JSON where it takes one)
//   6 the route
// Each request to /api/* writes exactly one log line (FR-011). Nothing is remembered between requests:
// the token is checked again every time (Story 2 scenario 3).
// F-006: a 403 of step 4 for a verified token (no hub group, no groups claim) is also written to the access log by the
// service identity and sent as access.denied (AM-13); the decision itself is F-004's and unchanged.
import { createServer, type Server } from "node:https";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createAccessSettingsReader } from "./access/access-settings-reader";
import { logRefusal } from "./access/refusal-log";
import { hasBody, MAX_SETTINGS_BODY_CHARACTERS, readJsonBody } from "./api/access-request-validation";
import { changeAccessSetting, getAccessSettings, previewAccessSettingsImpact, sendJson, type RouteOutcome } from "./api/access-settings-routes";
import { decideMyAccess, sendMyAccess, type BackendAccessServices } from "./api/me-access-route";
import { decideAuthOutcome } from "./auth/auth-decision";
import { JoseTokenVerifier } from "./auth/jose-token-verifier";
import type { TokenVerifier } from "./auth/token-verifier";
import { sendLiveness, sendReadiness } from "./api/health-routes";
import { buildSignedInUser, sendSignedInUser } from "./api/me-route";
import { sendProblem, type ProblemKind } from "./api/problem";
import { ClientRateLimit } from "./api/rate-limit";
import { resolveRequestId } from "./api/request-id";
import type { EnvironmentProfile } from "./config/environment-profile";
import type { AuthLog, LogReason } from "./logging/auth-log";
import { StdoutAuthLog } from "./logging/stdout-auth-log";

const MAX_AUTHORIZATION_CHARACTERS = 8192;

export interface BackendOptions {
  profile: EnvironmentProfile;
  tls: { cert: string | Buffer; key: string | Buffer };
  /** Defaults to the jose adapter. Tests pass a fake to reach one rule at a time. */
  verifier?: TokenVerifier;
  /** Defaults to standard output. */
  authLog?: AuthLog;
  /** The identity mock's local certificate, trusted for key reads in simulated mode only. */
  trustedCertificate?: Buffer;
  /** F-006's access services. Without them every F-006 route replies 503 and no refusal is access-logged. */
  access?: BackendAccessServices;
}

/** The routes served under /api. A path not listed, or sent with another method, is 404. */
const ME_PATH = "/api/me";
const MY_ACCESS_PATH = "/api/v1/me/access";
const SETTINGS_PATH = "/api/v1/access/settings";
const SETTING_KEY_PREFIX = `${SETTINGS_PATH}/`;
const IMPACT_PATH = `${SETTINGS_PATH}/impact`;

type ApiRoute = "me" | "my-access" | "settings" | "setting-change" | "impact";

function apiRouteOf(method: string | undefined, path: string): ApiRoute | undefined {
  if (method === "GET" && path === ME_PATH) return "me";
  if (method === "GET" && path === MY_ACCESS_PATH) return "my-access";
  if (method === "GET" && path === SETTINGS_PATH) return "settings";
  if (method === "POST" && path === IMPACT_PATH) return "impact";
  if (method === "PUT" && path.startsWith(SETTING_KEY_PREFIX)) return "setting-change";
  return undefined;
}

/** The routes that take a JSON body; every other route refuses one. */
const BODY_ROUTES: readonly ApiRoute[] = ["setting-change", "impact"];

export function createBackendServer(options: BackendOptions): Server {
  const { profile } = options;
  const verifier = options.verifier
    ?? new JoseTokenVerifier(profile, { trustedCertificate: profile.mode === "simulated" ? options.trustedCertificate : undefined });
  const authLog = options.authLog ?? new StdoutAuthLog();
  const rateLimit = new ClientRateLimit(profile.backend.rateLimit);
  const { access } = options;
  const settingsReader = createAccessSettingsReader();

  /** Ends the request with a problem reply and writes the one log line for it. */
  function refuse(response: ServerResponse, kind: ProblemKind, reason: LogReason, requestId: string, retryAfterSeconds?: number): void {
    authLog.write({ eventType: "request.refused", outcome: "refused", reason, requestId, mode: profile.mode });
    sendProblem(response, kind, requestId, retryAfterSeconds);
  }

  async function handleApi(request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> {
    const { requestId, invalid } = resolveRequestId(request.headers["x-request-id"]);
    response.setHeader("x-content-type-options", "nosniff");
    if (invalid) return refuse(response, "bad_request", "bad_request", requestId);

    const clientAddress = request.socket.remoteAddress ?? "unknown";
    if (!rateLimit.allow(clientAddress)) return refuse(response, "throttled", "throttled", requestId, rateLimit.retryAfterSeconds());

    const authorization = request.headers.authorization;
    if (url.search !== "" || (authorization !== undefined && authorization.length > MAX_AUTHORIZATION_CHARACTERS)) {
      return refuse(response, "bad_request", "bad_request", requestId);
    }
    const apiRoute = apiRouteOf(request.method, url.pathname);
    if (apiRoute === undefined) {
      response.statusCode = 404;
      response.setHeader("x-request-id", requestId);
      response.end();
      return;
    }

    const outcome = await decideAuthOutcome(authorization, verifier, profile);
    if (outcome.kind === "unavailable") return refuse(response, "identity_unavailable", "identity_unavailable", requestId);
    if (outcome.kind === "refused") {
      // Logging never depends on the caller's rights: a verified user with no hub group is logged like any refusal.
      if (access && outcome.objectId !== undefined) await logRefusal(access, { objectId: outcome.objectId, requestId, action: "read", receipt: "role" });
      return refuse(response, outcome.status === 401 ? "not_signed_in" : "not_allowed", outcome.reason, requestId);
    }
    // A route that takes no body refuses one: it could carry a role or a user, so it is refused, never read. A route
    // that takes one reads at most 4,000 characters of JSON.
    let body: unknown;
    if (BODY_ROUTES.includes(apiRoute)) {
      const read = await readJsonBody(request, MAX_SETTINGS_BODY_CHARACTERS);
      if (!read.ok) return refuse(response, "bad_request", "bad_request", requestId);
      body = read.value;
    } else if (apiRoute !== "me" && hasBody(request)) {
      return refuse(response, "bad_request", "bad_request", requestId);
    }

    authLog.write({ eventType: "sign_in.succeeded", outcome: "succeeded", requestId, objectId: outcome.claims.oid, mode: profile.mode });
    if (apiRoute === "me") return sendSignedInUser(response, buildSignedInUser(outcome.claims, outcome.roles, profile), requestId);
    if (!access) return sendProblem(response, "unavailable", requestId);

    if (apiRoute === "my-access") {
      const decided = await decideMyAccess(access, settingsReader, outcome.claims, requestId);
      if (decided.kind === "allowed") return sendMyAccess(response, decided.body, requestId);
      return sendProblem(response, decided.kind, requestId);
    }
    const repairGroupId = profile.identity.repairAdministratorGroupId;
    let routed: RouteOutcome;
    if (apiRoute === "settings") routed = await getAccessSettings(access, outcome.claims, requestId, repairGroupId);
    else if (apiRoute === "impact") routed = await previewAccessSettingsImpact(access, outcome.claims, requestId, body);
    else {
      const ifMatch = request.headers["if-match"];
      routed = await changeAccessSetting(access, outcome.claims, requestId, repairGroupId,
        // The seven keys are letters and dots, so the path segment is compared as sent, never decoded.
        url.pathname.slice(SETTING_KEY_PREFIX.length), typeof ifMatch === "string" ? ifMatch : undefined, body);
    }
    if (routed.kind === "problem") return sendProblem(response, routed.problem, requestId, undefined, routed.field);
    // Settings and totals change with every saved change, so no browser or proxy keeps them.
    sendJson(response, routed.body, requestId);
  }

  async function route(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "https://localhost");
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) return handleApi(request, response, url);
    if (request.method === "GET" && url.pathname === "/health/live") return sendLiveness(response);
    if (request.method === "GET" && url.pathname === "/health/ready") return sendReadiness(response, verifier);
    response.statusCode = 404;
    response.end();
  }

  return createServer({ cert: options.tls.cert, key: options.tls.key, minVersion: "TLSv1.2" }, (request, response) => {
    route(request, response).catch(() => {
      // An unexpected failure must not leak detail and must not leave the caller with access.
      if (!response.headersSent) response.statusCode = 500;
      response.end();
    });
  });
}
