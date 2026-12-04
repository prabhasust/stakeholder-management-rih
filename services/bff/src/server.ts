// The backend server on `node:https`, TLS 1.2 or higher (FR-005, FR-006, NFR-002).
// Every request to /api/* goes through the same steps, and the first failure ends it with no hub data:
//   1 request identifier  2 rate limit  3 input limits  4 token checks (auth-decision.ts)
//   5 F-006 request validation (no body where the route takes none; at most 4,000 characters of JSON where it takes one)
//   6 the route
// Each request to /api/* writes exactly one log line (FR-011). Nothing is remembered between requests:
// the token is checked again every time (Story 2 scenario 3).
// F-009: when the profile names the background service (`jobControl`), the job-control relay routes join step 6:
// their input limits are checked before step 4, and the relay decides on the confirmed groups (job-control/relay.ts).
// F-006: a 403 of step 4 for a verified token (no hub group, no groups claim) is also written to the access log by the
// service identity and sent as access.denied (AM-13); the decision itself is F-004's and unchanged.
import { createServer, type Server } from "node:https";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createAccessSettingsReader } from "./access/access-settings-reader";
import { logRefusal } from "./access/refusal-log";
import { changeRecordScopeAndSensitivity } from "./api/scope-change-route";
import { listAccessLogEntries } from "./api/access-log-routes";
import { createAccessReportExport, type ExportOutcome } from "./api/access-report-export";
import { serveReportExport } from "./api/access-report-export-route";
import { hasBody, MAX_SETTINGS_BODY_CHARACTERS, readJsonBody } from "./api/access-request-validation";
import {
  changeAccessSetting, getAccessSettings, previewAccessSettingsImpact, refusalBeforeSettingsReplay, sendJson, type RouteOutcome,
} from "./api/access-settings-routes";
import { createIdempotentReplies } from "./api/idempotent-replies";
import { decideMyAccess, sendMyAccess, type BackendAccessServices } from "./api/me-access-route";
import { decideAuthOutcomeWithCaller, type AuthOutcome, type MembershipSource } from "./auth/auth-decision";
import { JoseTokenVerifier } from "./auth/jose-token-verifier";
import type { TokenVerifier } from "./auth/token-verifier";
import { sendLiveness, sendReadiness } from "./api/health-routes";
import { buildSignedInUser, sendSignedInUser } from "./api/me-route";
import { sendProblem, type ProblemKind } from "./api/problem";
import { ClientRateLimit } from "./api/rate-limit";
import { resolveRequestId } from "./api/request-id";
import type { EnvironmentProfile } from "./config/environment-profile";
import {
  matchRelayRoute, MAX_RELAY_BODY_CHARACTERS, relayJobControl, type JobControlServices, type RelayedReply, type RelayRoute,
} from "./job-control/relay";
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
  /**
   * F-009: the directory pick-up's membership record and the hub clock. Required: every request is decided on what
   * the directory last said, so a backend with no pick-up confirms nobody (FR-010).
   */
  membership: MembershipSource;
  /**
   * F-009 (T034): what the job-control relay needs. The relay routes exist only when the profile has `jobControl`;
   * with the routes there but no services given, every relayed request gets the contract's 503 (fail closed).
   */
  jobControl?: JobControlServices;
}

/** The background service's reply, passed back unchanged: status, body, content type and Retry-After. */
function sendRelayed(response: ServerResponse, reply: RelayedReply, requestId: string): void {
  response.statusCode = reply.status;
  response.setHeader("x-request-id", requestId);
  response.setHeader("cache-control", "no-store");
  if (reply.contentType !== undefined) response.setHeader("content-type", reply.contentType);
  if (reply.retryAfter !== undefined) response.setHeader("retry-after", reply.retryAfter);
  response.end(reply.body);
}

/**
 * The relay body rule: none, optional or required JSON within the input limit. A value of undefined means no body.
 * The body is read even where none is taken, because a client may send an empty POST body in chunks: empty is none.
 */
async function readRelayBody(request: IncomingMessage, route: RelayRoute): Promise<{ ok: true; value: unknown } | { ok: false }> {
  let text = "";
  if (hasBody(request)) {
    request.setEncoding("utf8");
    for await (const chunk of request) {
      text += String(chunk);
      if (text.length > MAX_RELAY_BODY_CHARACTERS) return { ok: false };
    }
  }
  if (text === "") return route.body === "required" ? { ok: false } : { ok: true, value: undefined };
  if (route.body === "none") return { ok: false };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

/** The reasons `confirmMembership` gives (data-model §3). */
const MEMBERSHIP_REASONS: readonly string[] = ["membership_unconfirmed", "account_disabled", "token_predates_change"];

/** The problem reply for a refusal of the token checks. The reason itself goes to the log only. */
function problemOfRefusal(outcome: Extract<AuthOutcome, { kind: "refused" }>): ProblemKind {
  if (outcome.status === 503) return "identity_unavailable";
  if (outcome.reason === "token_predates_change") return "token_predates_change";
  return outcome.status === 401 ? "not_signed_in" : "not_allowed";
}

/** The routes served under /api. A path not listed, or sent with another method, is 404. */
const ME_PATH = "/api/me";
const MY_ACCESS_PATH = "/api/v1/me/access";
const SETTINGS_PATH = "/api/v1/access/settings";
const SETTING_KEY_PREFIX = `${SETTINGS_PATH}/`;
const IMPACT_PATH = `${SETTINGS_PATH}/impact`;
/** /api/v1/records/{table}/{id}/scope-change; the route checks the table and the id against the input limits. */
const SCOPE_CHANGE_PATH = /^\/api\/v1\/records\/([a-z][a-z-]{0,39})\/([^/]+)\/scope-change$/;
const LOG_ENTRIES_PATH = "/api/v1/access-log/entries";
const LOG_EXPORTS_PATH = "/api/v1/access-log/exports";

type ApiRoute = "me" | "my-access" | "settings" | "setting-change" | "impact" | "scope-change" | "log-entries" | "log-export";

function apiRouteOf(method: string | undefined, path: string): ApiRoute | undefined {
  if (method === "GET" && path === LOG_ENTRIES_PATH) return "log-entries";
  if (method === "POST" && path === LOG_EXPORTS_PATH) return "log-export";
  if (method === "POST" && SCOPE_CHANGE_PATH.test(path)) return "scope-change";
  if (method === "GET" && path === ME_PATH) return "me";
  if (method === "GET" && path === MY_ACCESS_PATH) return "my-access";
  if (method === "GET" && path === SETTINGS_PATH) return "settings";
  if (method === "POST" && path === IMPACT_PATH) return "impact";
  if (method === "PUT" && path.startsWith(SETTING_KEY_PREFIX)) return "setting-change";
  return undefined;
}

/** The routes that take a JSON body; every other route refuses one. */
const BODY_ROUTES: readonly ApiRoute[] = ["setting-change", "impact", "scope-change", "log-export"];

/** The first value of a request header, or undefined when it was not sent. */
/**
 * Whether a reply is kept for a repeated Idempotency-Key. A reply that says the outcome is unknown or the service was
 * unavailable is not: the caller is told to look and try again, and a repeat must then really be tried again.
 */
const RETRY_PROBLEMS: readonly ProblemKind[] = ["unavailable", "outcome_unknown", "log_unavailable", "throttled"];
function isFinalOutcome(routed: RouteOutcome): boolean {
  return routed.kind !== "problem" || !RETRY_PROBLEMS.includes(routed.problem);
}

function headerOf(request: IncomingMessage, name: string): string | undefined {
  const value = request.headers[name];
  return typeof value === "string" ? value : undefined;
}

export function createBackendServer(options: BackendOptions): Server {
  const { profile } = options;
  const verifier = options.verifier
    ?? new JoseTokenVerifier(profile, { trustedCertificate: profile.mode === "simulated" ? options.trustedCertificate : undefined });
  const authLog = options.authLog ?? new StdoutAuthLog();
  const rateLimit = new ClientRateLimit(profile.backend.rateLimit);
  const { access } = options;
  const settingsReader = createAccessSettingsReader();
  // One reply store for the server's life: a repeat of a settings change or a scope change gets its first reply.
  const idempotentReplies = createIdempotentReplies();
  // The access report export (T089): its per-user call limit, continuation tokens and kept CSV replies.
  const reportExport = { exporter: createAccessReportExport(), replies: createIdempotentReplies<ExportOutcome>() };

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
    const apiRoute = apiRouteOf(request.method, url.pathname);
    // F-009: the job-control relay routes exist only when the profile names the background service (T034). Their
    // path values, query and Idempotency-Key are checked here, before the token (contract order: input limits first).
    const relayMatch = profile.jobControl
      ? matchRelayRoute(request.method, url, { idempotencyKey: headerOf(request, "idempotency-key"), elevationRef: headerOf(request, "x-elevation-ref") })
      : undefined;
    if (relayMatch?.kind === "bad_request") return refuse(response, "bad_request", "bad_request", requestId);
    const relayRoute = relayMatch?.route;
    // Only the log entries route and the relay's list routes take a query string, each with its own input limits.
    const isQueryAllowed = apiRoute === "log-entries" || relayRoute !== undefined;
    if ((url.search !== "" && !isQueryAllowed) || (authorization !== undefined && authorization.length > MAX_AUTHORIZATION_CHARACTERS)) {
      return refuse(response, "bad_request", "bad_request", requestId);
    }
    if (apiRoute === undefined && relayRoute === undefined) {
      response.statusCode = 404;
      response.setHeader("x-request-id", requestId);
      response.end();
      return;
    }

    const { outcome, verifiedObjectId } = await decideAuthOutcomeWithCaller(authorization, verifier, profile, options.membership);
    if (outcome.kind === "unavailable") return refuse(response, "identity_unavailable", "identity_unavailable", requestId);
    if (outcome.kind === "refused") {
      // Logging never depends on the caller's rights: a verified user with no hub group is logged like any refusal.
      // A refusal before verification names nobody: nothing an unverified token says is trusted.
      // F-009: a membership refusal is written once, with its data-model §3 reason, by `refuse` below, and nowhere
      // else (T031: "nothing else"). F-006's access log keeps every other refusal of a verified token, as before.
      if (access && verifiedObjectId !== undefined && !MEMBERSHIP_REASONS.includes(outcome.reason)) {
        await logRefusal(access, { objectId: verifiedObjectId, requestId, action: "read", receipt: "role" });
      }
      return refuse(response, problemOfRefusal(outcome), outcome.reason, requestId);
    }
    if (relayRoute !== undefined) return serveRelay(request, response, relayRoute, outcome, requestId);
    if (apiRoute === undefined) return;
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
    if (apiRoute === "log-export") {
      return serveReportExport(response, access, reportExport, {
        claims: outcome.claims, requestId, idempotencyKey: headerOf(request, "idempotency-key"), body,
      });
    }
    const repairGroupId = profile.identity.repairAdministratorGroupId;
    let routed: RouteOutcome;
    if (apiRoute === "log-entries") routed = await listAccessLogEntries(access, outcome.claims, requestId, url.searchParams);
    else if (apiRoute === "settings") routed = await getAccessSettings(access, outcome.claims, requestId, repairGroupId);
    else if (apiRoute === "impact") routed = await previewAccessSettingsImpact(access, outcome.claims, requestId, body);
    else {
      // The two changing routes take an Idempotency-Key (contract). A repeat is decided against the current settings
      // first, then its input is checked, and only then is its kept reply given (pr feedback 2 item 1, pr feedback 3
      // item 1; FR-008, FR-015): a refusal is logged and sent as usual, an allowed repeat with bad input gets the 400,
      // and only an allowed repeat with valid input gets the kept reply, with no second store call, entry or event.
      const idempotencyKey = headerOf(request, "idempotency-key");
      if (!idempotentReplies.isValidKey(idempotencyKey)) return sendProblem(response, "bad_request", requestId, undefined, "Idempotency-Key");
      const replayKey = `${request.method} ${url.pathname}`;
      const [, table = "", id = ""] = SCOPE_CHANGE_PATH.exec(url.pathname) ?? [];
      // The seven setting keys are letters and dots, so the path segment is compared as sent, never decoded.
      const settingKey = url.pathname.slice(SETTING_KEY_PREFIX.length);
      const ifMatch = headerOf(request, "if-match");
      const replayed = idempotentReplies.replayOf(outcome.claims.oid, replayKey, idempotencyKey);
      if (replayed) {
        // Until F-049 the scope change refuses every caller (CR-F006-04), so its decision is the route itself.
        const refusal = apiRoute === "scope-change"
          ? await changeRecordScopeAndSensitivity(access, outcome.claims, requestId, { table, id, idempotencyKey, body })
          : await refusalBeforeSettingsReplay(access, outcome.claims, requestId, repairGroupId, settingKey, ifMatch, body);
        routed = refusal ?? replayed;
      } else {
        routed = apiRoute === "scope-change"
          ? await changeRecordScopeAndSensitivity(access, outcome.claims, requestId, { table, id, idempotencyKey, body })
          : await changeAccessSetting(access, outcome.claims, requestId, repairGroupId, settingKey, ifMatch, body);
        if (isFinalOutcome(routed)) idempotentReplies.keep(outcome.claims.oid, replayKey, idempotencyKey, routed);
      }
    }
    if (routed.kind === "problem") return sendProblem(response, routed.problem, requestId, undefined, routed.field);
    // Settings and totals change with every saved change, so no browser or proxy keeps them.
    sendJson(response, routed.body, requestId);
  }

  /**
   * F-009 (T034, data-model §11): a job-control request whose token and membership passed. The relay decides on the
   * confirmed groups and roles the decision left in `outcome`; a refusal is 403 and nothing is sent.
   */
  async function serveRelay(
    request: IncomingMessage, response: ServerResponse, relayRoute: RelayRoute,
    outcome: Extract<AuthOutcome, { kind: "allowed" }>, requestId: string,
  ): Promise<void> {
    const read = await readRelayBody(request, relayRoute);
    if (!read.ok) return refuse(response, "bad_request", "bad_request", requestId);
    authLog.write({ eventType: "sign_in.succeeded", outcome: "succeeded", requestId, objectId: outcome.claims.oid, mode: profile.mode });
    const settings = profile.jobControl!;
    const timeLimitMilliseconds = profile.identity.keyFetchTimeLimitSeconds * 1000;
    if (!options.jobControl) {
      // Routes without the services to relay: the contract's "does not answer" 503, nothing sent (fail closed).
      return sendRelayed(response, {
        status: 503, contentType: "application/problem+json",
        body: JSON.stringify({ type: "urn:srih:problem:dependency-unavailable", title: "The background service is not available.", status: 503, correlationId: requestId }),
      }, requestId);
    }
    const caller = { oid: outcome.claims.oid, confirmedGroups: outcome.claims.groups ?? [], roles: outcome.roles, requestId };
    const relayed = await relayJobControl(relayRoute, read.value, caller, { baseUrl: settings.baseUrl, timeLimitMilliseconds }, options.jobControl);
    if (relayed.kind === "refused") return sendProblem(response, "not_allowed", requestId);
    return sendRelayed(response, relayed.reply, requestId);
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
