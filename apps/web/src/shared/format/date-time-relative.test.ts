// F-050 T024 (FR-061): the relative time and the exact date and time a conversation row shows.
import { describe, expect, it } from "vitest";
import { formatDateTime, formatRelative } from "./date-time";

const now = "2026-12-01T00:00:00.000Z";

describe("formatRelative", () => {
  it.each([
    ["2026-11-30T23:59:40.000Z", "just now"],
    ["2026-11-30T23:55:00.000Z", "5 minutes ago"],
    ["2026-11-30T23:00:00.000Z", "1 hour ago"],
    ["2026-11-27T00:00:00.000Z", "4 days ago"],
    ["2026-10-01T00:00:00.000Z", "2 months ago"],
    ["2024-11-01T00:00:00.000Z", "2 years ago"],
    ["2026-12-02T00:00:00.000Z", "just now"],
  ])("%s reads %s", (instant, words) => {
    expect(formatRelative(instant, now)).toBe(words);
  });
});

describe("formatDateTime", () => {
  it("reads the Canberra date and time", () => {
    expect(formatDateTime("2026-11-27T00:00:00.000Z")).toBe("27 Nov 2026, 11:00 am");
  });
});
