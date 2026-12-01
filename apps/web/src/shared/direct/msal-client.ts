// The one sign-in client: the only file in the web app that imports MSAL (FR-001, FR-002, FR-009, FR-012, BI-09).
// Authorization code flow with PKCE and a redirect. It asks for the backend scope and nothing else: no User.Read,
// no Graph call. The sign-in cache lives in sessionStorage, so closing the tab ends it.
import { createStandardPublicClientApplication, ProtocolMode, type Configuration } from "@azure/msal-browser";
import type { Situation } from "../situation";
import type { WebSettings } from "../config/web-settings";

export interface SignInClient {
  /** Finishes a redirect that has just come back. "none" when there is no sign-in and no cached account. */
  completeRedirect: () => Promise<"signed_in" | "cancelled" | "none">;
  startSignIn: () => Promise<void>;
  signOut: () => Promise<void>;
  clearCache: () => void;
  getToken: () => Promise<string>;
}

/** The scopes asked for at sign-in. */
export function buildLoginRequest(settings: WebSettings): { scopes: string[] } {
  return { scopes: ["openid", "profile", settings.backendScope] };
}

function homeAddress(): string | undefined {
  return globalThis.location ? `${globalThis.location.origin}/` : undefined;
}

export function buildMsalConfig(settings: WebSettings): Configuration {
  return {
    auth: {
      clientId: settings.clientId,
      authority: settings.authority,
      // Only the profile's authority is trusted (T-11).
      knownAuthorities: [new URL(settings.authority).host],
      // The identity service has the app's address registered with a closing slash.
      redirectUri: homeAddress(),
      postLogoutRedirectUri: homeAddress(),
    },
    cache: { cacheLocation: "sessionStorage" },
    // The identity mock speaks plain OpenID Connect, so simulated mode asks for that. Real Entra ID needs no setting.
    system: settings.simulated ? { protocolMode: ProtocolMode.OIDC } : {},
  };
}

// MSAL reports a cancelled or refused sign-in as an error returned in the redirect.
function isCancelled(error: unknown): boolean {
  const code = (error as { errorCode?: string }).errorCode ?? "";
  return code === "user_cancelled" || code === "access_denied";
}

/** Makes the sign-in client. Throws a plain `Error` carrying a `Situation` when the identity service cannot be reached. */
export async function createSignInClient(settings: WebSettings): Promise<SignInClient> {
  const app = await createStandardPublicClientApplication(buildMsalConfig(settings));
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
        throw error;
      }
    },
    async startSignIn() {
      await app.loginRedirect({ ...request, prompt: "select_account" });
    },
    async signOut() {
      await app.logoutRedirect();
    },
    clearCache() {
      sessionStorage.clear();
    },
    async getToken() {
      const account = app.getActiveAccount() ?? app.getAllAccounts()[0];
      if (!account) throw new Error("not_signed_in" satisfies Situation);
      const result = await app.acquireTokenSilent({ ...request, account });
      return result.accessToken;
    },
  };
}
