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

/**
 * Kept in `sessionStorage` for the session only (F-015 FR-007, ADR-F015-02): the role lens choice, as two role ids or
 * nothing at all for "Any". It holds ids only, never a role name, so a changed mark can name nothing.
 */
export const ROLE_LENS_KEY = "srih.roleLens";

const SESSION_MARK_KEYS = [NAVIGATION_COLLAPSED_KEY, TEAMS_HOST_KEY, TEAMS_THEME_KEY, DENSITY_KEY, NAVIGATION_GROUPS_KEY, ROLE_LENS_KEY];

/** The role lens choice: a client-side role id and a stakeholder-side role id, each `null` for "Any". Both `null` is "All contexts". */
export interface RoleLensMark {
  internalRole: string | null;
  externalRole: string | null;
}

const ALL_CONTEXTS: RoleLensMark = { internalRole: null, externalRole: null };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuidOrNull = (value: unknown): value is string | null => value === null || (typeof value === "string" && UUID.test(value));

/** The stored choice, or "All contexts" when there is none, storage is blocked or the value is anything but the two fields. */
export function readRoleLensMark(): RoleLensMark {
  try {
    const stored: unknown = JSON.parse(window.sessionStorage.getItem(ROLE_LENS_KEY) ?? "null");
    if (stored === null || typeof stored !== "object" || Array.isArray(stored)) return ALL_CONTEXTS;
    const fields = stored as Record<string, unknown>;
    const hasOnlyTheTwo = Object.keys(fields).length === 2 && "internalRole" in fields && "externalRole" in fields;
    return hasOnlyTheTwo && isUuidOrNull(fields.internalRole) && isUuidOrNull(fields.externalRole)
      ? { internalRole: fields.internalRole, externalRole: fields.externalRole }
      : ALL_CONTEXTS;
  } catch {
    return ALL_CONTEXTS; // blocked or unreadable: the roomiest choice, which narrows nothing
  }
}

/** Holds the choice; "All contexts" is held as nothing, as comfortable density is. */
export function writeRoleLensMark(choice: RoleLensMark): void {
  try {
    if (choice.internalRole === null && choice.externalRole === null) window.sessionStorage.removeItem(ROLE_LENS_KEY);
    else window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: choice.internalRole, externalRole: choice.externalRole }));
  } catch {
    // Storage is blocked: the choice lasts until the next page load.
  }
}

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
