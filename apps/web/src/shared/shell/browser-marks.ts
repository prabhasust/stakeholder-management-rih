// The marks the shell keeps in the browser (F-010 data-model.md 3.3; F-050 data-model.md 4). None holds a name, an id or a
// token (T-13). Each is read and written in one place, so the source scan (T093) can list every storage write.

/** Kept in `localStorage`: the person has read the privacy notice on this browser. Value `yes`. */
export const PRIVACY_NOTICE_SEEN_KEY = "srih.privacyNoticeSeen";

/** Kept in `sessionStorage` for the session only. */
export const NAVIGATION_COLLAPSED_KEY = "srih.navigationCollapsed";
export const TEAMS_HOST_KEY = "srih.host";
export const TEAMS_THEME_KEY = "srih.teamsTheme";
/** Kept in `sessionStorage` for the session only (F-050 FR-007): the one value is `compact`; comfortable is held as nothing. */
export const DENSITY_KEY = "srih.density";

/** Kept in `sessionStorage` for the session only (F-051 FR-016): the keys of the navigation groups the person closed. */
export const NAVIGATION_GROUPS_KEY = "srih.navGroups";

const SESSION_MARK_KEYS = [NAVIGATION_COLLAPSED_KEY, TEAMS_HOST_KEY, TEAMS_THEME_KEY, DENSITY_KEY, NAVIGATION_GROUPS_KEY];

/** The closed groups. Only keys in `groupKeys` (the catalogue's) are read, so a changed mark can name nothing else. */
export function readClosedGroups(groupKeys: readonly string[]): string[] {
  try {
    const stored: unknown = JSON.parse(window.sessionStorage.getItem(NAVIGATION_GROUPS_KEY) ?? "[]");
    return Array.isArray(stored) ? groupKeys.filter((key) => stored.includes(key)) : [];
  } catch {
    return []; // blocked or unreadable: every group starts open
  }
}

export function writeClosedGroups(closed: readonly string[]): void {
  try {
    window.sessionStorage.setItem(NAVIGATION_GROUPS_KEY, JSON.stringify(closed));
  } catch {
    // Storage is blocked: the choice lasts until the next page load.
  }
}

export type Density = "comfortable" | "compact";

/** The density chosen for this session: compact only when the stored value is exactly `compact`. */
export function readDensity(): Density {
  try {
    return window.sessionStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable";
  } catch {
    return "comfortable"; // storage is blocked: the default, which is the roomier choice
  }
}

/** Holds the choice (compact as `compact`, comfortable as nothing) and sets it on the document so every screen follows at once. */
export function writeDensity(density: Density): void {
  document.documentElement.setAttribute("data-density", density);
  try {
    if (density === "compact") window.sessionStorage.setItem(DENSITY_KEY, "compact");
    else window.sessionStorage.removeItem(DENSITY_KEY);
  } catch {
    // Storage is blocked: the choice lasts until the next page load.
  }
}

/** Removes every session mark and the density on the document. Called at sign-out and time-out. The privacy mark stays: it belongs to the browser. */
export function clearSessionMarks(): void {
  document.documentElement.removeAttribute("data-density");
  try {
    for (const key of SESSION_MARK_KEYS) window.sessionStorage.removeItem(key);
  } catch {
    // Storage is not available, so there is no mark to clear.
  }
}
