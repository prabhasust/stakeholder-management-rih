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

export interface BffClient {
  getSignedInUser: () => Promise<SignedInUser>;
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

export function createBffClient(options: BffClientOptions): BffClient {
  const baseUrl = options.baseUrl ?? "";
  const doFetch = options.fetchImpl ?? fetch;

  async function sendMe(token: string): Promise<Response> {
    try {
      return await doFetch(`${baseUrl}/api/me`, {
        headers: { Authorization: `Bearer ${token}`, "X-Request-Id": newRequestId() },
      });
    } catch {
      throw new BffError("down");
    }
  }

  async function getSignedInUser(): Promise<SignedInUser> {
    let reply = await sendMe(await options.getToken());
    // A joiner's token predates the group: one new token, one more try. A second such reply is a plain 401 (T-06).
    if (predatesChange(reply)) reply = await sendMe(await options.getToken({ forceRefresh: true }));
    if (reply.status === 401) { options.onRefused(); throw new BffError("not_signed_in"); }
    if (reply.status === 403) { options.onRefused(); throw new BffError("not_allowed"); }
    if (reply.status === 429) throw new BffError("throttled", Number(reply.headers.get("Retry-After")) || undefined);
    if (reply.status === 503) throw new BffError("identity_unavailable");
    if (reply.status !== 200) throw new BffError("bad_data");
    const body: unknown = await reply.json().catch(() => undefined);
    if (!isSignedInUser(body)) throw new BffError("bad_data");
    return body;
  }

  return { getSignedInUser };
}
