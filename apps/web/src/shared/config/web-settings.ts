// The public settings the web app may know (FR-002, FR-009, NFR-ARC-11).
// The build copies only these fields out of the environment profile. Nothing else from the profile reaches the browser:
// no hub group, no credential name, no connector setting.

export interface WebSettings {
  /** The one trusted issuer (the profile's `identity.trustedIssuer`). */
  authority: string;
  /** The web app's own client id; a public client has no secret. */
  clientId: string;
  /** The backend scope, `api://<bff-app-id>/access_as_user`. */
  backendScope: string;
  /** True in simulated mode: the app then shows the SIMULATED DATA marker (FE-30). */
  simulated: boolean;
  slowNoticeSeconds: number;
  timeLimitSeconds: number;
  sessionTimeoutMinutes: number;
}

interface ProfileShape {
  mode: string;
  identity: { trustedIssuer: string; webClientId: string; backendScope: string };
  signIn: { slowNoticeSeconds: number; timeLimitSeconds: number };
  session: { timeoutMinutes: number };
}

/** Picks the allow-listed public fields from a checked environment profile. Used by the build. */
export function pickWebSettings(profile: ProfileShape): WebSettings {
  return {
    authority: profile.identity.trustedIssuer,
    clientId: profile.identity.webClientId,
    backendScope: profile.identity.backendScope,
    simulated: profile.mode === "simulated",
    slowNoticeSeconds: profile.signIn.slowNoticeSeconds,
    timeLimitSeconds: profile.signIn.timeLimitSeconds,
    sessionTimeoutMinutes: profile.session.timeoutMinutes,
  };
}

declare const __SRIH_WEB_SETTINGS__: WebSettings;

/** The settings the build put into this app. */
export function readWebSettings(): WebSettings {
  return __SRIH_WEB_SETTINGS__;
}
