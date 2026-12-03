// The values a Teams tab puts in the address (F-010 FR-028, R-09, threat T-11): `host=teams`, `theme` and `page`.
// No Teams library is used. Each value is checked against a fixed list and anything else is ignored. `page` is turned
// into a catalogue item key, never used as a path, so an address cannot send the app somewhere else.
// `host` and `theme` are kept in sessionStorage for the session, because a page move drops the query; `page` is used
// once, when the tab opens. Sign-out clears them (clearSessionMarks).
import { NAVIGATION_ITEM_KEYS, type NavigationItemKey } from "../../../../../packages/navigation-catalogue";
import { TEAMS_HOST_KEY, TEAMS_THEME_KEY } from "./browser-marks";

export type ShellHost = "browser" | "teams";
export type ShellTheme = "default" | "dark" | "contrast";

export interface TeamsHostValues {
  host: ShellHost;
  theme: ShellTheme;
  page: NavigationItemKey | null;
}

const THEMES: readonly ShellTheme[] = ["default", "dark", "contrast"];

function isTheme(value: string | null): value is ShellTheme {
  return value !== null && (THEMES as readonly string[]).includes(value);
}

function isItemKey(value: string | null): value is NavigationItemKey {
  return value !== null && (NAVIGATION_ITEM_KEYS as readonly string[]).includes(value);
}

function readStored(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Storage is blocked: the values hold until the next page move only.
  }
}

/** Reads and checks the Teams values from the address `search` (for example `?host=teams&theme=dark`). */
export function readTeamsHost(search: string): TeamsHostValues {
  const query = new URLSearchParams(search);

  if (query.get("host") === "teams") {
    store(TEAMS_HOST_KEY, "teams");
    const theme = query.get("theme");
    if (isTheme(theme)) store(TEAMS_THEME_KEY, theme);
  }

  const inTeams = readStored(TEAMS_HOST_KEY) === "teams";
  const storedTheme = readStored(TEAMS_THEME_KEY);
  const page = query.get("page");
  return {
    host: inTeams ? "teams" : "browser",
    theme: inTeams && isTheme(storedTheme) ? storedTheme : "default",
    page: inTeams && isItemKey(page) ? page : null,
  };
}
