// What the sign-in screens need from outside: the settings, the one sign-in client and the backend client.
// Passed in, so a test can give fakes and the app gives the real ones.
import type { BffClient } from "../../shared/api/bff-client";
import type { WebSettings } from "../../shared/config/web-settings";
import { createSignInClient, type SignInClient } from "../../shared/direct/msal-client";
import { readTeamsHost } from "../../shared/shell/teams-host";

export interface AppDeps {
  settings: WebSettings;
  client: SignInClient;
  bff: BffClient;
}

/** In a Teams tab that offers single sign-on, Teams signs the user in (F-018 FR-026). Everywhere else, F-004 does. */
export async function createHubSignInClient(settings: WebSettings): Promise<SignInClient> {
  const inTeams = readTeamsHost(window.location.search).host === "teams";
  // Teams puts this object on the page when it can sign the user in to a tab.
  const offersSingleSignOn = (window as { nestedAppAuthBridge?: unknown }).nestedAppAuthBridge !== undefined;
  if (!inTeams || !offersSingleSignOn) return createSignInClient(settings);
  // Loaded only in a Teams tab, so it adds nothing to anyone else's first load (F-010's budget).
  const { createTeamsSignInClient } = await import("./nested-app-sign-in.js");
  return createTeamsSignInClient(settings);
}
