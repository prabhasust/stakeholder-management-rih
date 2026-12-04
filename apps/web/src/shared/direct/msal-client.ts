// The one sign-in client: the only file in the web app that imports MSAL (FR-001, FR-002, FR-009, FR-012, BI-09).
// Authorization code flow with PKCE and a redirect. It asks for the backend scope and nothing else: no User.Read,
// no Graph call. The sign-in cache lives in sessionStorage, so closing the tab ends it.
import { createStandardPublicClientApplication, ProtocolMode, type Configuration, type INetworkModule } from "@azure/msal-browser";
import type { WebSettings } from "../config/web-settings";
import { SignInError, type Situation } from "../situation";

/** What the identity service last answered when it did not answer well: the status (0 when nothing came back). */
interface Failure { status: number; retryAfterSeconds?: number }

/**
 * MSAL's own network calls, made by this client so it can see how a call failed. MSAL turns a refused or unusable
 * reply into an error that no longer says whether the service was down, busy or sent bad data (FR-008).
 */
export class RecordingNetworkClient implements INetworkModule {
  public lastFailure: Failure | undefined;

  public sendGetRequestAsync<T>(url: string, options?: { headers?: Record<string, string> }) {
    return this.send<T>("GET", url, options);
  }

  public sendPostRequestAsync<T>(url: string, options?: { headers?: Record<string, string>; body?: string }) {
    return this.send<T>("POST", url, options);
  }

  private async send<T>(method: string, url: string, options?: { headers?: Record<string, string>; body?: string }) {
    this.lastFailure = undefined;
    let reply: Response;
    try {
      reply = await fetch(url, { method, headers: options?.headers, body: options?.body });
    } catch (error) {
      this.lastFailure = { status: 0 };
      throw error;
    }
    const headers: Record<string, string> = {};
    reply.headers.forEach((value, name) => { headers[name] = value; });
    if (reply.status >= 500 || reply.status === 429) {
      this.lastFailure = { status: reply.status, retryAfterSeconds: Number(reply.headers.get("Retry-After")) || undefined };
    }
    const body = (await reply.json().catch(() => ({}))) as T;
    return { headers, body, status: reply.status };
  }
}

/** Says which situation a failed sign-in step was, from how the identity service last answered. */
export function situationFromFailure(failure: Failure | undefined): SignInError {
  if (!failure) return new SignInError("bad_data"); // a 200 that MSAL could not use: a doubled or wrong reply
  if (failure.status === 429) return new SignInError("throttled", failure.retryAfterSeconds);
  if (failure.status === 502) return new SignInError("bad_data");
  return new SignInError("down"); // nothing came back (0), or the service said it was unavailable
}

export interface SignInClient {
  /** Finishes a redirect that has just come back. "none" when there is no sign-in and no cached account. */
  completeRedirect: () => Promise<"signed_in" | "cancelled" | "none">;
  /** Sends the page to the identity service, but only if `shouldNavigate` still says yes at the moment it would leave. */
  startSignIn: (shouldNavigate: () => boolean) => Promise<void>;
  signOut: () => Promise<void>;
  clearCache: () => void;
  getToken: (options?: { forceRefresh?: boolean }) => Promise<string>;
}

/** The scopes asked for at sign-in. */
export function buildLoginRequest(settings: WebSettings): { scopes: string[] } {
  return { scopes: ["openid", "profile", settings.backendScope] };
}

function homeAddress(): string | undefined {
  return globalThis.location ? `${globalThis.location.origin}/` : undefined;
}

export function buildMsalConfig(
  settings: WebSettings,
  networkClient?: INetworkModule,
  onRedirectNavigate?: () => boolean,
): Configuration {
  return {
    auth: {
      clientId: settings.clientId,
      authority: settings.authority,
      // Only the profile's authority is trusted (T-11).
      knownAuthorities: [new URL(settings.authority).host],
      // The identity service has the app's address registered with a closing slash.
      redirectUri: homeAddress(),
      postLogoutRedirectUri: homeAddress(),
      ...(onRedirectNavigate ? { onRedirectNavigate } : {}),
    },
    cache: { cacheLocation: "sessionStorage" },
    // The identity mock speaks plain OpenID Connect, so simulated mode asks for that. Real Entra ID needs no setting.
    system: {
      ...(settings.environmentMode === "simulated" ? { protocolMode: ProtocolMode.OIDC } : {}),
      ...(networkClient ? { networkClient } : {}),
    },
  };
}

// MSAL reports a cancelled or refused sign-in as an error returned in the redirect.
function isCancelled(error: unknown): boolean {
  const code = (error as { errorCode?: string }).errorCode ?? "";
  return code === "user_cancelled" || code === "access_denied";
}

/** Makes the sign-in client. Throws a plain `Error` carrying a `Situation` when the identity service cannot be reached. */
export async function createSignInClient(settings: WebSettings): Promise<SignInClient> {
  const network = new RecordingNetworkClient();
  // MSAL asks this just before it leaves the page for the identity service. The answer is the current attempt's.
  let mayLeaveThePage: () => boolean = () => true;
  const app = await createStandardPublicClientApplication(buildMsalConfig(settings, network, () => mayLeaveThePage()));
  const request = buildLoginRequest(settings);

  return {
    async completeRedirect() {
      try {
        const result = await app.handleRedirectPromise();
        if (result?.account) app.setActiveAccount(result.account);
        // A page reload inside the same tab session has no redirect result but still holds the cached account.
        return result || app.getAllAccounts().length > 0 ? "signed_in" : "none";
      } catch (error) {
        if (isCancelled(error)) return "cancelled";
        throw situationFromFailure(network.lastFailure);
      }
    },
    async startSignIn(shouldNavigate) {
      // False keeps the user here, so a slow identity service cannot pull the page away after the time limit has
      // ended the attempt (FR-008).
      mayLeaveThePage = shouldNavigate;
      try {
        await app.loginRedirect({ ...request, prompt: "select_account" });
      } catch (error) {
        throw error instanceof SignInError ? error : situationFromFailure(network.lastFailure);
      }
    },
    async signOut() {
      mayLeaveThePage = () => true;
      await app.logoutRedirect();
    },
    clearCache() {
      sessionStorage.clear();
    },
    async getToken(options: { forceRefresh?: boolean } = {}) {
      const account = app.getActiveAccount() ?? app.getAllAccounts()[0];
      if (!account) throw new SignInError("not_signed_in");
      // F-009 (FR-004): forceRefresh skips the cached token, so the new one carries a group the directory just added.
      const result = await app.acquireTokenSilent({ ...request, account, forceRefresh: options.forceRefresh === true });
      return result.accessToken;
    },
  };
}
