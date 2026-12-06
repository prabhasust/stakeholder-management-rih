// The typed client for the backend-for-frontend (FR-003, FR-005, FR-017).
// Every call carries the bearer token and a new X-Request-Id. A refusal becomes a `BffError` that names the
// situation, so the screen can show the right message and never a signed-in state.
import { newRequestId } from "../request-id";
import type { Situation } from "../situation";
import type { SignedInUser } from "../signed-in-user";

export type { SignedInUser };

export class BffError extends Error {
  public constructor(
    public readonly situation: Situation,
    public readonly retryAfterSeconds?: number,
  ) {
    super(situation);
  }
}

/** One call to a backend route other than `/api/me` (F-028: the Ask pane's two routes). */
export interface BffRequest {
  method: "GET" | "POST";
  /** A backend-for-frontend path on the app's own origin, starting `/api/`. */
  path: string;
  /** Sent as JSON when given. */
  body?: unknown;
  /** The request id to send; a new one when not given. The caller keeps it to match the reply's `requestId`. */
  requestId?: string;
  /** Stops the request when aborted (F-028 CR-F028-06). Without one the request behaves exactly as before. */
  signal?: AbortSignal;
}

/** A reply as the screen needs it: the status, the wait time of a 429, and the JSON body if there was one. */
export interface BffReply {
  status: number;
  retryAfterSeconds?: number;
  body: unknown;
}

export interface BffClient {
  getSignedInUser: (options?: { signal?: AbortSignal }) => Promise<SignedInUser>;
  /**
   * Sends one request with the user's token. A 401 clears the sign-in cache. A network failure is a `BffError("down")`;
   * an aborted request throws the browser's own `AbortError`, so the caller can tell a cancel from a failure.
   * Optional so a test's fake of the sign-in call alone still fits; `createBffClient` always provides it, and the
   * app shows no Ask pane for a client without it.
   */
  send?: (request: BffRequest) => Promise<BffReply>;
}

export interface BffClientOptions {
  /** `forceRefresh` asks the identity service for a new token instead of the cached one (F-009 FR-004). */
  getToken: (options?: { forceRefresh?: boolean }) => Promise<string>;
  /** Called on a 401 or 403, to clear the sign-in cache. */
  onRefused: () => void;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

// Contract 1.1.0 (F-010) adds `roles` and `environmentMode`; a reply without them is not a signed-in user.
const userFields = ["objectId", "tenantId", "displayName", "userPrincipalName", "groupIds", "hubGroupIds", "simulated", "roles", "environmentMode"];

// A 200 that is not exactly one user object is bad data (a doubled reply is an array): never signed in on it.
function isSignedInUser(body: unknown): body is SignedInUser {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return false;
  return userFields.every((field) => field in body);
}

// F-009 (FR-004, ADR-004): the backend's one signal that the token is older than a group the directory has added.
// Only the header is read: the body is never used to decide anything, and never names a place to go (T-19).
const TOKEN_PREDATES_CHANGE = 'error_description="token_predates_change"';

function predatesChange(reply: Response): boolean {
  return reply.status === 401 && (reply.headers.get("WWW-Authenticate") ?? "").includes(TOKEN_PREDATES_CHANGE);
}

export function createBffClient(options: BffClientOptions): BffClient & Required<Pick<BffClient, "send">> {
  const baseUrl = options.baseUrl ?? "";
  const doFetch = options.fetchImpl ?? fetch;

  // A cancel is not a failure: the browser's AbortError goes to the caller as it is.
  const isAbort = (error: unknown): boolean => error instanceof DOMException && error.name === "AbortError";

  async function sendMe(token: string, signal?: AbortSignal): Promise<Response> {
    try {
      return await doFetch(`${baseUrl}/api/me`, {
        headers: { Authorization: `Bearer ${token}`, "X-Request-Id": newRequestId() },
        ...(signal ? { signal } : {}),
      });
    } catch (error) {
      if (isAbort(error)) throw error;
      throw new BffError("down");
    }
  }

  async function send(request: BffRequest): Promise<BffReply> {
    const token = await options.getToken();
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, "X-Request-Id": request.requestId ?? newRequestId() };
    if (request.body !== undefined) headers["Content-Type"] = "application/json";
    let reply: Response;
    try {
      reply = await doFetch(`${baseUrl}${request.path}`, {
        method: request.method,
        headers,
        body: request.body === undefined ? undefined : JSON.stringify(request.body),
        ...(request.signal ? { signal: request.signal } : {}),
      });
    } catch (error) {
      if (isAbort(error)) throw error;
      throw new BffError("down");
    }
    if (reply.status === 401) options.onRefused();
    const retryAfter = Number(reply.headers.get("Retry-After"));
    return {
      status: reply.status,
      retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
      body: await reply.json().catch(() => undefined),
    };
  }

  async function getSignedInUser(callOptions?: { signal?: AbortSignal }): Promise<SignedInUser> {
    let reply = await sendMe(await options.getToken(), callOptions?.signal);
    // A joiner's token predates the group: one new token, one more try. A second such reply is a plain 401 (T-06).
    if (predatesChange(reply)) reply = await sendMe(await options.getToken({ forceRefresh: true }), callOptions?.signal);
    if (reply.status === 401) { options.onRefused(); throw new BffError("not_signed_in"); }
    if (reply.status === 403) { options.onRefused(); throw new BffError("not_allowed"); }
    if (reply.status === 429) throw new BffError("throttled", Number(reply.headers.get("Retry-After")) || undefined);
    if (reply.status === 503) throw new BffError("identity_unavailable");
    if (reply.status !== 200) throw new BffError("bad_data");
    const body: unknown = await reply.json().catch(() => undefined);
    if (!isSignedInUser(body)) throw new BffError("bad_data");
    return body;
  }

  return { getSignedInUser, send };
}
