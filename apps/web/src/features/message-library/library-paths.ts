// The message library's addresses (F-022 UI-03, UI-04). Only a record id goes in an address; a typed keyword never does.
export const POSITIONS_PATH = "/positions";

export const positionPathOf = (id: string) => `/positions/${id}`;

const POSITION_PATH = /^\/positions\/([0-9a-f-]{36})$/i;

export type LibraryAddress = { page: "library" } | { page: "position"; id: string };

/** Which library screen an address shows, or undefined when there is none there (the shell's not found). */
export function libraryPageOf(path: string): LibraryAddress | undefined {
  if (path === POSITIONS_PATH) return { page: "library" };
  const position = POSITION_PATH.exec(path);
  return position ? { page: "position", id: position[1] } : undefined;
}
