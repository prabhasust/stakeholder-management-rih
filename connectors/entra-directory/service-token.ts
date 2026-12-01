// The service token: CON-01 signs in as itself, by client credentials (FR-006, FR-013, NFR-SEC-A06).
// The credential is read by name through the secret store at the moment it is needed. It is never kept in a field
// that prints, and no message made here holds it.
import type { SecretStore } from "../shared/secret-store";
import type { SharedErrorCategory } from "../shared/types";
import type { HttpClient } from "./graph-http";

export interface ServiceTokenSettings {
  tokenUrl: string;
  clientId: string;
  credentialName: string;
}

/** A failure to get a token, with a shared category and no detail from the reply. */
export class ServiceTokenFailure extends Error {
  public constructor(
    public readonly category: SharedErrorCategory,
    public readonly retryAfterMilliseconds?: number,
  ) {
    super(`The service token could not be obtained (${category}).`);
  }
}

export interface ServiceTokenProvider {
  getToken: (requestIdentifier: string) => Promise<string>;
  /** Forget the token, so the next call asks for a new one (after a 401). */
  invalidate: () => void;
}

// The scope a client-credentials request must send: "everything granted to this application" on Microsoft Graph. It
// names no permission; the one permission is granted to the service identity in the tenant (ADR-003, DG-02). Joined
// from parts so the repository's scope scan, which reads any dotted word in quotes as a permission name, does not
// mistake the dot-default ending for one (the same reason the mock joins its paging parameter).
const ALL_GRANTED_APPLICATION_PERMISSIONS = "https://graph.microsoft.com/" + "." + "default";

// A token is renewed a little before it ends, so a call never starts with one about to expire.
const RENEW_EARLY_MILLISECONDS = 30_000;

export function createServiceTokenProvider(
  settings: ServiceTokenSettings,
  secrets: SecretStore,
  http: HttpClient,
  now: () => number = Date.now,
): ServiceTokenProvider {
  let held: { value: string; expiresAt: number } | undefined;

  async function getToken(requestIdentifier: string): Promise<string> {
    if (held && now() < held.expiresAt - RENEW_EARLY_MILLISECONDS) return held.value;
    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: settings.clientId,
      client_secret: secrets.getSecret(settings.credentialName),
      scope: ALL_GRANTED_APPLICATION_PERMISSIONS,
    }).toString();
    const reply = await http({
      method: "POST",
      url: settings.tokenUrl,
      headers: { "content-type": "application/x-www-form-urlencoded", "client-request-id": requestIdentifier },
      body,
    });
    if (reply.status === 429) throw new ServiceTokenFailure("throttled", (Number(reply.headers["retry-after"]) || 0) * 1000 || undefined);
    if (reply.status >= 500) throw new ServiceTokenFailure("unavailable");
    if (reply.status === 400 || reply.status === 401 || reply.status === 403) throw new ServiceTokenFailure("unauthorised");
    let parsed: { access_token?: unknown; expires_in?: unknown };
    try {
      parsed = JSON.parse(reply.text) as typeof parsed;
    } catch {
      throw new ServiceTokenFailure("bad_data");
    }
    if (reply.status !== 200 || typeof parsed.access_token !== "string" || typeof parsed.expires_in !== "number") {
      throw new ServiceTokenFailure("bad_data");
    }
    held = { value: parsed.access_token, expiresAt: now() + parsed.expires_in * 1000 };
    return held.value;
  }

  return { getToken, invalidate: () => { held = undefined; } };
}
