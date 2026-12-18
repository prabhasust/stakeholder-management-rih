// F-022 T016 (T-LIM-01 limit part; CR-F022-01 F; FR-007, BRU-03): the route-specific body limit. `createIssue`, `updateIssue`,
// `createPosition`, `createPositionVersion` and `updatePositionVersion` take up to 24,000 characters (a state of play or a
// wording); every other route keeps 4,000. A body over its limit is refused before it is held in memory.
import { Readable } from "node:stream";
import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { bodyLimitOf, MAX_RECORD_BODY_CHARACTERS, MAX_SETTINGS_BODY_CHARACTERS, readJsonBody } from "../../services/bff/src/api/access-request-validation";

const LARGE = ["createIssue", "updateIssue", "createPosition", "createPositionVersion", "updatePositionVersion"];
const bodyOf = (characters: number): IncomingMessage => Readable.from([JSON.stringify({ text: "x".repeat(characters - 11) })]) as unknown as IncomingMessage;

describe("T-LIM-01 the body limit", () => {
  it("fr_007 the limits are the plan's: 24,000 and 4,000", () => {
    expect(MAX_RECORD_BODY_CHARACTERS).toBe(24_000);
    expect(MAX_SETTINGS_BODY_CHARACTERS).toBe(4_000);
  });

  it.each(LARGE)("fr_007 %s takes up to 24,000 characters", (operation) => {
    expect(bodyLimitOf(operation)).toBe(24_000);
  });

  it.each(["linkToIssue", "discardPositionVersion", "submitPositionVersion", "approvePositionVersion", "retirePosition", "updatePosition", "changeAccessSetting", ""])(
    "fr_007 %s keeps 4,000 characters", (operation) => {
      expect(bodyLimitOf(operation)).toBe(4_000);
    });

  it("fr_007 a body of exactly the limit is read; one character more is refused", async () => {
    expect((await readJsonBody(bodyOf(24_000), bodyLimitOf("createIssue"))).ok).toBe(true);
    expect(await readJsonBody(bodyOf(24_001), bodyLimitOf("createIssue"))).toEqual({ ok: false, reason: "too_large" });
  });

  it("fr_007 a 5,000-character body is refused on a route that keeps 4,000, and read on one that takes 24,000", async () => {
    expect(await readJsonBody(bodyOf(5_000), bodyLimitOf("updatePosition"))).toEqual({ ok: false, reason: "too_large" });
    expect((await readJsonBody(bodyOf(5_000), bodyLimitOf("updatePositionVersion"))).ok).toBe(true);
  });
});
