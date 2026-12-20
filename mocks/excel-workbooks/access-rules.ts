// The workbooks mock's copy of the access rules (workbooks-mock.md XW-01 to XW-04, XW-07). Early warning only, never
// proof (AGENTS.md):
//   XW-01 / XW-02 a user reaches only their own drive; another user's path or item is "not found" (the drive store
//                 answers by owner, so there is no way to ask for another user's file);
//   XW-03 only a token this mock issued for a live run, of kind `delegated` (the Outlook mocks' helper, one copy);
//   XW-04 a file is created only where the path is free;
//   XW-07 a write needs a session opened on that file.
// This file holds the checks that are not a lookup: the shape of a path, a session and a range.
export { isDelegatedKind, seededUserIds } from "../outlook-mail/access-rules";
import type { CellRange } from "./drive-store";

/** The contract's path rule: relative to the drive root, no "..", no leading "/", ends in .xlsx, at most 400 characters. */
const PATH_SHAPE = /^[^\\:*?"<>|]+\.xlsx$/;
export function isAllowedPath(path: string): boolean {
  if (path.length < 1 || path.length > 400 || path.startsWith("/") || !PATH_SHAPE.test(path)) return false;
  return !path.split("/").some((segment) => segment === ".." || segment === "." || segment === "");
}

/** XW-07: a write is allowed only on a session this file holds. */
export function isLiveSession(sessions: ReadonlySet<string>, sessionId: string | string[] | undefined): sessionId is string {
  return typeof sessionId === "string" && sessions.has(sessionId);
}

/** A block of values fits its range exactly (rows by columns). */
export function fitsRange(range: CellRange, values: readonly (readonly unknown[])[]): boolean {
  return values.length === range.lastRow - range.firstRow + 1 && values.every((row) => row.length === range.lastColumn - range.firstColumn + 1);
}
