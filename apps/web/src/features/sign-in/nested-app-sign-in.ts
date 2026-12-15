// Single sign-on in the Teams tab (F-018 FR-026; ADR-F018-05). The user is already signed in to Teams, so Teams hands
// the hub a token and no sign-in page shows. When that fails the user sees why and a "Sign in" button, and no data
// (P-15). A tab that offers no single sign-on uses F-004's sign-in instead (sign-in-deps.ts).
import type { SignInClient } from "../../shared/direct/msal-client";
import { createHostApp } from "../../shared/direct/msal-host-app";
import type { WebSettings } from "../../shared/config/web-settings";
import { SignInError } from "../../shared/situation";

export async function createTeamsSignInClient(settings: WebSettings): Promise<SignInClient> {
  const teams = await createHostApp(settings);

  /** Turns any failure into the one thing the user is told. */
  async function throughTeams<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch {
      throw new SignInError("teams_failed");
    }
  }

  return {
    // There is no redirect to finish: asking Teams for a token is the sign-in.
    async completeRedirect() {
      await throughTeams(() => teams.getTokenSilently(false));
      return "signed_in";
    },
    async startSignIn(shouldNavigate) {
      await throughTeams(() => teams.askUserToSignIn());
      // Opening the tab again signs in with what Teams now holds, unless this attempt has already ended.
      if (shouldNavigate()) window.location.reload();
    },
    // The account belongs to Teams, so the hub only forgets what it kept (useSignIn clears the cache first).
    async signOut() {},
    clearCache() {
      sessionStorage.clear();
    },
    getToken: (options = {}) => throughTeams(() => teams.getTokenSilently(options.forceRefresh === true)),
  };
}
