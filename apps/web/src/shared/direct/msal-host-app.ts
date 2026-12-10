// Nested app authentication with MSAL (F-018 FR-026; ADR-F018-05): the app that hosts the hub (the Teams tab) signs the
// user in and hands the hub a token for its own backend. The scopes are the same as at F-004's sign-in, so no Graph
// scope is asked for. Kept apart from msal-client.ts so that only a Teams tab loads it.
import { createNestablePublicClientApplication } from "@azure/msal-browser";
import type { WebSettings } from "../config/web-settings";
import { buildLoginRequest, buildMsalConfig } from "./msal-client";

/** What the hub asks of the app that hosts it. */
export interface HostApp {
  /** A token for the hub from the account the host is signed in with, with no prompt. */
  getTokenSilently: (forceRefresh: boolean) => Promise<string>;
  /** Lets the host prompt the user to sign in. */
  askUserToSignIn: () => Promise<void>;
}

export async function createHostApp(settings: WebSettings): Promise<HostApp> {
  const app = await createNestablePublicClientApplication(buildMsalConfig(settings));
  const request = buildLoginRequest(settings);
  return {
    async getTokenSilently(forceRefresh) {
      const result = await app.acquireTokenSilent({ ...request, forceRefresh });
      return result.accessToken;
    },
    async askUserToSignIn() {
      await app.loginPopup(request);
    },
  };
}
