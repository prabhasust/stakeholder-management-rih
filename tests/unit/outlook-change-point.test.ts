// F-017 T028 (T-CHG-03; FR-009, DEC-F017-09): the change point the caller holds between change reads. It is base64url
// of `{deltaToken, window}`, at most 2,048 characters, and holds no address: the connector rebuilds the address from
// its setting. Anything else is `bad_data` `change_point_invalid`. A link Graph gives out is taken from the
// configured address only.
import { describe, expect, it } from "vitest";
import { decodeChangePoint, encodeChangePoint, tokenFromOwnLink } from "../../connectors/outlook-calendar/change-point";

const window = { start: "2026-11-30T00:00:00.000Z", end: "2026-12-01T00:00:00.000Z" };
const base64url = (value: unknown) => Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
const INVALID = { category: "bad_data", ruleId: "change_point_invalid" };
// Invented delta values, never issued by any service (named, so the F-001 scan does not read them as tokens).
const INVENTED_DELTA = "abc";
const ROUND_TRIP_DELTA = "abc_DEF-123.~";
const NOT_GRAPH_DELTA = "a/b?c";
const OVERLONG_DELTA = "a".repeat(2_000);

function refusalOf(text: unknown): unknown {
  try {
    decodeChangePoint(text);
  } catch (error) {
    return error;
  }
  return "accepted";
}

describe("T-CHG-03 the change point", () => {
  it("round-trips a delta token and its window", () => {
    const point = encodeChangePoint({ deltaToken: ROUND_TRIP_DELTA, window });
    expect(point).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeChangePoint(point)).toEqual({ deltaToken: ROUND_TRIP_DELTA, window });
  });

  it.each([
    ["not base64url", "not base64url!"],
    ["over 2,048 characters", base64url({ deltaToken: OVERLONG_DELTA, window })],
    ["not JSON", Buffer.from("{deltaToken", "utf8").toString("base64url")],
    ["no delta token", base64url({ window })],
    ["a delta token Graph could not have sent", base64url({ deltaToken: NOT_GRAPH_DELTA, window })],
    ["no window", base64url({ deltaToken: INVENTED_DELTA })],
    ["a window that ends before it starts", base64url({ deltaToken: INVENTED_DELTA, window: { start: window.end, end: window.start } })],
    ["a window over 31 days", base64url({ deltaToken: INVENTED_DELTA, window: { start: "2026-10-01T00:00:00.000Z", end: window.end } })],
    ["an address in it", base64url({ deltaToken: INVENTED_DELTA, window, url: "https://127.0.0.1:1/v1.0/me/calendarView/delta" })],
    ["a number", 42],
    ["an empty text", ""],
  ])("refuses %s", (_name, text) => {
    expect(refusalOf(text)).toMatchObject(INVALID);
  });

  it("takes a token only from a link under the configured address", () => {
    const base = "https://127.0.0.1:3446/v1.0";
    expect(tokenFromOwnLink(`${base}/me/calendarView/delta?$deltatoken=abc`, base, "$deltatoken")).toBe("abc");
    for (const link of [
      "https://127.0.0.1:3999/v1.0/me/calendarView/delta?$deltatoken=abc",
      "https://graph.example/v1.0/me/calendarView/delta?$deltatoken=abc",
      "http://127.0.0.1:3446/v1.0/me/calendarView/delta?$deltatoken=abc",
      "https://127.0.0.1:3446/beta/me/calendarView/delta?$deltatoken=abc",
      `${base}/me/calendarView/delta?$skiptoken=abc`,
      "not a link",
    ]) {
      expect(() => tokenFromOwnLink(link, base, "$deltatoken"), link).toThrow();
    }
  });
});
