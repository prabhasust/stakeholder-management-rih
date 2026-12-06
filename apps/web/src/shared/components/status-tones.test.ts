// F-050 T014 (FR-013, BI-17): the status words and their tones have one definition. F-014's person mapping and F-013's
// work-record mapping both come from status-tones.ts, with the values each feature already had.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PERSON_STATUS_TONES, WORK_STATUS_TONES, workStatusTone } from "./status-tones";

describe("status-tones: the person mapping is F-014's", () => {
  it("fr_013 Active is good, Moved is cooling and Left is steady, each with its word", () => {
    expect(PERSON_STATUS_TONES.active).toEqual({ tone: "good", word: "Active" });
    expect(PERSON_STATUS_TONES.moved).toEqual({ tone: "cooling", word: "Moved" });
    expect(PERSON_STATUS_TONES.left).toEqual({ tone: "steady", word: "Left" });
  });
});

describe("status-tones: the work-record mapping is F-013's", () => {
  it("fr_013 each stored status gives the tone F-013's STATUS_TONES gave", () => {
    expect(WORK_STATUS_TONES).toEqual({
      open: "steady", active: "good", confirmed: "good", draft: "cooling", "in-progress": "steady",
      overdue: "overdue", done: "good", closed: "good",
    });
  });
  it("fr_013 any other word is shown as steady", () => {
    expect(workStatusTone("unheard-of")).toBe("steady");
    expect(workStatusTone("overdue")).toBe("overdue");
  });
});

describe("status-tones: one definition", () => {
  it("bi_17 neither RecordHeader nor RegisterBadges defines a mapping of its own", () => {
    const header = readFileSync("apps/web/src/shared/records/RecordHeader.tsx", "utf8");
    const badges = readFileSync("apps/web/src/features/register/RegisterBadges.tsx", "utf8");
    expect(header).not.toMatch(/const STATUS_TONES/);
    expect(badges).not.toMatch(/const PERSON_STATUS\b/);
    expect(header).toContain("status-tones");
    expect(badges).toContain("status-tones");
  });
});
