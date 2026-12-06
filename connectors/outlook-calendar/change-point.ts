// The change point and the links of the calendar connector (FR-009, DEC-F017-09).
// A change point is what the caller keeps between two change reads: base64url of `{deltaToken, window}`, at most 2,048
// characters. It holds no address. The connector rebuilds the address from its own setting, so a change point that was
// changed by hand cannot send the user's token anywhere else. Likewise a token is taken from a next or delta link only
// when the link points under the configured address.
import { makeFailure, type CalendarFailure } from "./vendor-errors";

export const MAX_CHANGE_POINT_LENGTH = 2_048;
const MAX_WINDOW_MILLISECONDS = 31 * 24 * 60 * 60 * 1000;
/** What Graph puts in `$deltatoken` and `$skiptoken` (contract). */
const GRAPH_TOKEN = /^[A-Za-z0-9._~-]{1,1024}$/;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

export interface ChangeWindow {
  start: string;
  end: string;
}

export interface ChangePoint {
  deltaToken: string;
  window: ChangeWindow;
}

const invalid = (): CalendarFailure => makeFailure("bad_data", { ruleId: "change_point_invalid" });

/** True for a window of at most 31 days whose end is after its start, written as ISO 8601 instants. */
export function isWindow(value: unknown): value is ChangeWindow {
  if (typeof value !== "object" || value === null) return false;
  const { start, end } = value as Partial<ChangeWindow>;
  if (typeof start !== "string" || typeof end !== "string") return false;
  const from = Date.parse(start);
  const to = Date.parse(end);
  return !Number.isNaN(from) && !Number.isNaN(to) && to > from && to - from <= MAX_WINDOW_MILLISECONDS;
}

export function encodeChangePoint(point: ChangePoint): string {
  const text = Buffer.from(JSON.stringify({ deltaToken: point.deltaToken, window: point.window }), "utf8").toString("base64url");
  // A token Graph gave out that makes the point too long cannot be kept; the caller re-reads the window instead.
  if (text.length > MAX_CHANGE_POINT_LENGTH) throw makeFailure("bad_data");
  return text;
}

/** Reads a change point this connector wrote, or refuses it with `change_point_invalid`. */
export function decodeChangePoint(text: unknown): ChangePoint {
  if (typeof text !== "string" || text.length === 0 || text.length > MAX_CHANGE_POINT_LENGTH || !BASE64URL.test(text)) throw invalid();
  let value: unknown;
  try {
    value = JSON.parse(Buffer.from(text, "base64url").toString("utf8"));
  } catch {
    throw invalid();
  }
  if (typeof value !== "object" || value === null) throw invalid();
  // Exactly the two fields: anything more (an address, say) means the point was not written here.
  const keys = Object.keys(value).sort();
  if (keys.length !== 2 || keys[0] !== "deltaToken" || keys[1] !== "window") throw invalid();
  const { deltaToken, window } = value as { deltaToken: unknown; window: unknown };
  if (typeof deltaToken !== "string" || !GRAPH_TOKEN.test(deltaToken) || !isWindow(window)) throw invalid();
  return { deltaToken, window: { start: window.start, end: window.end } };
}

/**
 * The value of one query parameter (`$deltatoken`, `$skiptoken`) of a link Graph gave out, when the link points under
 * the configured address; anything else is bad data, and the link is never followed.
 */
export function tokenFromOwnLink(link: string, baseUrl: string, parameter: "$deltatoken" | "$skiptoken"): string {
  let address: URL;
  try {
    address = new URL(link);
  } catch {
    throw makeFailure("bad_data");
  }
  const base = new URL(baseUrl);
  if (address.origin !== base.origin || !address.pathname.startsWith(`${base.pathname}/`)) throw makeFailure("bad_data");
  const token = address.searchParams.get(parameter);
  if (token === null || !GRAPH_TOKEN.test(token)) throw makeFailure("bad_data");
  return token;
}
