// The backend server on `node:https`, TLS 1.2 or higher (FR-005, FR-006, NFR-002).
// Every request to /api/* goes through the same steps, and the first failure ends it with no hub data:
//   1 request identifier  2 rate limit  3 input limits  4 token checks (auth-decision.ts)  5 the route
// Each request to /api/* writes exactly one log line (FR-011). Nothing is remembered between requests:
// the token is checked again every time (Story 2 scenario 3).
import { createServer, type Server } from "node:https";
import type { IncomingMessage, ServerResponse } from "node:http";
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
}

export function createBackendServer(options: BackendOptions): Server {
  const { profile } = options;
  const verifier = options.verifier
    ?? new JoseTokenVerifier(profile, { trustedCertificate: profile.mode === "simulated" ? options.trustedCertificate : undefined });
  const authLog = options.authLog ?? new StdoutAuthLog();
  const rateLimit = new ClientRateLimit(profile.backend.rateLimit);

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
    if (request.method !== "GET" || url.pathname !== "/api/me") {
      response.statusCode = 404;
      response.setHeader("x-request-id", requestId);
      response.end();
      return;
    }

    const outcome = await decideAuthOutcome(authorization, verifier, profile);
    if (outcome.kind === "unavailable") return refuse(response, "identity_unavailable", "identity_unavailable", requestId);
    if (outcome.kind === "refused") return refuse(response, outcome.status === 401 ? "not_signed_in" : "not_allowed", outcome.reason, requestId);

    authLog.write({ eventType: "sign_in.succeeded", outcome: "succeeded", requestId, objectId: outcome.claims.oid, mode: profile.mode });
    sendSignedInUser(response, buildSignedInUser(outcome.claims, outcome.roles, profile), requestId);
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
