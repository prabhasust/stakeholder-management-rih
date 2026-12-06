// The read doors' cursor (F-013 FR-009, FR-012; data-model section 3, research R-09, threat T-04). A cursor is opaque:
// base64url of `{ v: 1, s, q }`, where `s` is the store's own cursor (F-005's `$skiptoken`, or the search skip count)
// and `q` is an HMAC-SHA-256 of the query it came from. It carries no query text: no keyword, filter value or field
// name. A cursor sent with any other query, or signed with another key, is refused, so a page of one query can never
// be read with another.
//
// The key: in simulated mode a new random key at each backend start, held in memory only, so a restart makes old
// cursors invalid and the list starts again at page 1. In hosted mode one key shared by every instance comes from
// configuration (OI-F013-04, handed to F-011). It is never in browser code.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** F-005's limit: search reaches at most the first 10,000 matches. */
export const SEARCH_MATCH_LIMIT = 10_000;
const CURSOR_VERSION = 1;
const MAX_CURSOR_CHARACTERS = 2048;
const CURSOR_PATTERN = /^[A-Za-z0-9_-]+$/;

export interface CursorKey {
  readonly secret: Buffer;
}

/** The query a cursor is bound to: table, fields, filters, sort, order, archived option, page size (and keyword). */
export type BoundQuery = Readonly<Record<string, unknown>>;

/** A key from configuration (hosted mode), or a new random one (simulated mode, one per start). */
export function createCursorKey(secret: Buffer = randomBytes(32)): CursorKey {
  return { secret };
}

/** The query as text with its keys in a fixed order, so the same query always binds the same way. */
function canonicalText(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalText).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).filter(([, inner]) => inner !== undefined).sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([name, inner]) => `${JSON.stringify(name)}:${canonicalText(inner)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function bindingOf(key: CursorKey, storeCursor: string, query: BoundQuery): string {
  // The store cursor is signed with the query, so neither can be changed on its own.
  return createHmac("sha256", key.secret).update(`${storeCursor}\n${canonicalText(query)}`).digest("base64url");
}

/** The cursor a page hands back for the store's next cursor. */
export function issueCursor(key: CursorKey, storeCursor: string, query: BoundQuery): string {
  const body = { v: CURSOR_VERSION, s: storeCursor, q: bindingOf(key, storeCursor, query) };
  return Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
}

/** The store cursor inside a cursor sent with this query, or undefined when it is malformed or bound to another. */
export function readCursor(key: CursorKey, cursor: string, query: BoundQuery): string | undefined {
  if (cursor.length > MAX_CURSOR_CHARACTERS || !CURSOR_PATTERN.test(cursor)) return undefined;
  let body: unknown;
  try {
    body = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
  } catch {
    return undefined;
  }
  const { v, s, q } = (body ?? {}) as { v?: unknown; s?: unknown; q?: unknown };
  if (v !== CURSOR_VERSION || typeof s !== "string" || typeof q !== "string") return undefined;
  const expected = Buffer.from(bindingOf(key, s, query));
  const sent = Buffer.from(q);
  return expected.length === sent.length && timingSafeEqual(expected, sent) ? s : undefined;
}

/** A search cursor: as readCursor, and the skip it holds must be a whole number from 0 to 10,000. */
export function readSearchCursor(key: CursorKey, cursor: string, query: BoundQuery): string | undefined {
  const skip = readCursor(key, cursor, query);
  if (skip === undefined || !/^\d{1,5}$/.test(skip) || Number(skip) > SEARCH_MATCH_LIMIT) return undefined;
  return skip;
}

/** The next search cursor: none when the store has no more, or when the next page would start at the 10,000th match. */
export function nextSearchCursor(key: CursorKey, nextSkip: string | undefined, query: BoundQuery): string | undefined {
  if (nextSkip === undefined || !/^\d+$/.test(nextSkip) || Number(nextSkip) >= SEARCH_MATCH_LIMIT) return undefined;
  return issueCursor(key, nextSkip, query);
}
