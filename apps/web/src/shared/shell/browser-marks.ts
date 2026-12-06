// The marks the shell keeps in the browser (F-010 data-model.md 3.3). None holds a name, an id or a token (T-13).
// Each is read and written in one place, so the source scan (T093) can list every storage write.

/** Kept in `localStorage`: the person has read the privacy notice on this browser. Value `yes`. */
export const PRIVACY_NOTICE_SEEN_KEY = "srih.privacyNoticeSeen";

/** Kept in `sessionStorage` for the session only. */
export const NAVIGATION_COLLAPSED_KEY = "srih.navigationCollapsed";
export const TEAMS_HOST_KEY = "srih.host";
export const TEAMS_THEME_KEY = "srih.teamsTheme";

const SESSION_MARK_KEYS = [NAVIGATION_COLLAPSED_KEY, TEAMS_HOST_KEY, TEAMS_THEME_KEY];

/** Removes every session mark. Called at sign-out and time-out. The privacy mark stays: it belongs to the browser. */
export function clearSessionMarks(): void {
  try {
    for (const key of SESSION_MARK_KEYS) window.sessionStorage.removeItem(key);
  } catch {
    // Storage is not available, so there is no mark to clear.
  }
}
