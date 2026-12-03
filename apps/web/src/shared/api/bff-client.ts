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
  getToken: () => Promise<string>;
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

export function createBffClient(options: BffClientOptions): BffClient {
  const baseUrl = options.baseUrl ?? "";
  const doFetch = options.fetchImpl ?? fetch;

  async function getSignedInUser(): Promise<SignedInUser> {
    const token = await options.getToken();
    let reply: Response;
    try {
      reply = await doFetch(`${baseUrl}/api/me`, {
        headers: { Authorization: `Bearer ${token}`, "X-Request-Id": newRequestId() },
      });
    } catch {
      throw new BffError("down");
    }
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
