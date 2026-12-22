// F-042 (DEC-F031-PACK-01, "page follows position"): the role lens answer of F-015 may gain F-042's one commitment, the own-G
// test commitment, and nothing else. This guard proves it: read the file as the base held it (the base with F-031), take F-042's id
// out of the file as it is now, and the two must be the same, apart from the pack version stamp.
// If this fails, F-042 changed an earlier entry. Fix the generator, not this test.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { isBriefingItem } from "../support/briefing-pack";
import { F042_OWN_G_ITEM_ID } from "../support/f042-added-rows";

/** The base F-042 merged: it holds F-031 (second parent of the merge 44d46b791f2). */
const BASE_COMMIT = "ce3828c29ce";
const ROLE_LENS_PATH = "data/synthetic/answer-key/role-lens-answer-key.json";
// F-045 (pack 2.37.0) adds its own issues PACK-ISS-80001, PACK-ISS-80002 and PACK-ISS-80004 to the surfaces and mustNotAppear lists,
// and PACK-ISS-80003 to LS-06 (listed for one role, in mustNotAppear for another). That is F-045's intended change, so they are
// taken out as well before the file is compared with F-042's base.
const F045_OWN_ISSUE_IDS = ["PACK-ISS-80001", "PACK-ISS-80002", "PACK-ISS-80003", "PACK-ISS-80004"];

/** F-042's own id, or one of F-030's briefing ids: the two features that add to this answer after the base. F-030's are set aside. */
const isSetAside = (entry: unknown, id: string): boolean => {
  if (typeof entry === "string") return entry === id || isBriefingItem(entry);
  // F-030 adds one whole surface, for its own subject (PACK-PER-30001): it is set aside with its ids.
  const subject = (entry as { subject?: unknown } | null)?.subject;
  return typeof subject === "string" && isBriefingItem(subject);
};

/** Takes the id, and F-030's ids, out of every array that lists them, wherever the array is. Everything else is left as it is. */
function withoutId(value: unknown, id: string): unknown {
  if (Array.isArray(value)) return value.filter((entry) => !isSetAside(entry, id)).map((entry) => withoutId(entry, id));
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, withoutId(inner, id)]));
  }
  return value;
}

/** The canonical form with the pack version stamp blanked, the only difference a regeneration may make on its own. */
function withoutVersion(value: unknown): string {
  return canonicalJson(JSON.parse(JSON.stringify(value).replace(/"packVersion":"[\d.]+"/g, '"packVersion":""')));
}

describe("the role lens answer gains F-042's own-G commitment and nothing else", () => {
  const nowText = readFileSync(ROLE_LENS_PATH, "utf8");

  it("lists the own-G commitment on at least one surface", () => {
    expect(nowText).toContain(`"${F042_OWN_G_ITEM_ID}"`);
  });

  it("is the base's file once that one id is taken out", () => {
    const baseText = execFileSync("git", ["show", `${BASE_COMMIT}:${ROLE_LENS_PATH}`], { encoding: "utf8", maxBuffer: 1024 * 1024 * 1024 });
    const withoutF042 = withoutId(JSON.parse(nowText), F042_OWN_G_ITEM_ID);
    const now = withoutVersion(F045_OWN_ISSUE_IDS.reduce(withoutId, withoutF042));
    expect(now).toBe(withoutVersion(JSON.parse(baseText)));
  });
});
