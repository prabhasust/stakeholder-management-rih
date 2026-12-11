// The public settings the web app may know (FR-002, FR-009, NFR-ARC-11; F-010 FR-002, FR-006, FR-010, FR-022).
// The build copies only these fields out of the environment profile. Nothing else from the profile reaches the browser:
// no hub group, no group-to-role mapping, no credential name, no connector setting (threat T-09).
import {
  NAVIGATION_ITEM_KEYS,
  type HubRoleId,
  type NavigationItemKey,
} from "../../../../../packages/navigation-catalogue";

/** A shell text shown to people, with whether the client has set it yet. A placeholder is shown as one (FR-022). */
export interface ContentValue {
  value: string;
  status: "placeholder" | "client_value";
}

/** The overrides of one token value set: token name to a value the profile schema has already checked (FR-017). */
export type TokenOverrides = Record<string, string>;

export interface ShellWebSettings {
  appName: ContentValue;
  logo: { path: string; altText: ContentValue };
  help: ContentValue;
  supportContact: ContentValue;
  privacyNotice: ContentValue;
  acknowledgementOfCountry: ContentValue;
  navigation: Array<{ itemKey: NavigationItemKey; roles: HubRoleId[] }>;
  theme: Partial<Record<"light" | "dark" | "contrast", TokenOverrides>>;
}

export interface WebSettings {
  /** The one trusted issuer (the profile's `identity.trustedIssuer`). */
  authority: string;
  /** The web app's own client id; a public client has no secret. */
  clientId: string;
  /** The backend scope, `api://<bff-app-id>/access_as_user`. */
  backendScope: string;
  /**
   * The profile's `mode`, copied unchecked: a missing value is `null` and a wrong value stays as it is, so the
   * marker rule sees what the profile said and shows the marker unless the mode is exactly `live` (R-06, FR-010).
   */
  environmentMode: unknown;
  slowNoticeSeconds: number;
  timeLimitSeconds: number;
  sessionTimeoutMinutes: number;
  shell: ShellWebSettings;
  /** Shown in the footer. From `SRIH_BUILD_VERSION` at build time; `local` when it is not set. */
  buildVersion: string;
}

interface ProfileShape {
  mode?: unknown;
  identity: { trustedIssuer: string; webClientId: string; backendScope: string };
  signIn: { slowNoticeSeconds: number; timeLimitSeconds: number };
  session: { timeoutMinutes: number };
  shell: Omit<ShellWebSettings, "theme" | "help"> & { help: ContentValue; theme?: ShellWebSettings["theme"] };
}

/** Same-origin file under /assets/ only: no address, no `..` (FE-21, FE-25). */
const SAME_ORIGIN_LOGO_PATH = /^\/assets\/[a-z0-9-]{1,64}\.(svg|png)$/;

/** The build stops, with this plain message, when the navigation rows are not the 18 catalogue items in order. */
function checkNavigationRows(rows: ShellWebSettings["navigation"]): void {
  const keys = rows.map((row) => row.itemKey);
  const matches = keys.length === NAVIGATION_ITEM_KEYS.length && keys.every((key, index) => key === NAVIGATION_ITEM_KEYS[index]);
  if (!matches) throw new Error("The setting shell.navigation must name each of the 18 navigation items exactly once, in catalogue order.");
}

/** Picks the allow-listed public fields from an environment profile. Used by the build. */
export function pickWebSettings(profile: ProfileShape, buildVersion = "local"): WebSettings {
  checkNavigationRows(profile.shell.navigation);
  if (!SAME_ORIGIN_LOGO_PATH.test(profile.shell.logo.path)) {
    throw new Error("The setting shell.logo.path must be a file under /assets/ on this site.");
  }
  return {
    authority: profile.identity.trustedIssuer,
    clientId: profile.identity.webClientId,
    backendScope: profile.identity.backendScope,
    environmentMode: profile.mode ?? null,
    slowNoticeSeconds: profile.signIn.slowNoticeSeconds,
    timeLimitSeconds: profile.signIn.timeLimitSeconds,
    sessionTimeoutMinutes: profile.session.timeoutMinutes,
    shell: {
      appName: profile.shell.appName,
      logo: profile.shell.logo,
      help: profile.shell.help,
      supportContact: profile.shell.supportContact,
      privacyNotice: profile.shell.privacyNotice,
      acknowledgementOfCountry: profile.shell.acknowledgementOfCountry,
      navigation: profile.shell.navigation,
      theme: profile.shell.theme ?? {},
    },
    buildVersion,
  };
}

declare const __SRIH_WEB_SETTINGS__: WebSettings;

/** The settings the build put into this app. */
export function readWebSettings(): WebSettings {
  return __SRIH_WEB_SETTINGS__;
}
