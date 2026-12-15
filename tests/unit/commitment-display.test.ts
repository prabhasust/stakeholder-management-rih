// F-021 T054 (TS-28 part; FR-012, FR-030, NFR-UX-04). Written first: it fails until T055 builds the display helpers.
// A status, an overdue or due-soon mark, a removal and a sensitivity level each show an icon and a word, never colour alone.
// Dates read like "27 Nov 2026" in Canberra. The word "scope" appears nowhere. An overdue commitment takes the overdue tone,
// icon and word; one due today does not (it is "Due soon", FR-012).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  dueDateWords, dueMarkOf, removalShown, sensitivityShown, statusShown, teamWord,
} from "../../apps/web/src/features/commitments/commitment-display";
import { commitmentTimelineDisplay } from "../../apps/web/src/features/commitments/commitment-timeline-display";
import { OVERDUE_WORD, DUE_SOON_WORD } from "../../apps/web/src/shared/design-messages";

describe("TS-28 status, due mark, removal and sensitivity (FR-012, FR-030)", () => {
  it.each([
    ["open", "Open"], ["in-progress", "In progress"], ["done", "Done"], ["cancelled", "Cancelled"],
  ] as const)("nfr_ux_04 the status %s shows an icon and the word %s", (status, word) => {
    const shown = statusShown(status);
    expect(shown.word).toBe(word);
    expect(shown.icon).toBeTruthy();
    expect(shown.tone).toBeTruthy();
  });

  it("fr_012 an overdue commitment takes the overdue tone, icon and word", () => {
    expect(dueMarkOf("overdue")).toEqual({ tone: "overdue", icon: "overdue", word: OVERDUE_WORD });
  });

  it("fr_012 a commitment due today or soon is Due soon and not overdue, with its own icon and word", () => {
    const mark = dueMarkOf("due-soon");
    expect(mark).toMatchObject({ word: DUE_SOON_WORD });
    expect(mark?.tone).not.toBe("overdue");
    expect(mark?.icon).not.toBe("overdue");
  });

  it("fr_012 a commitment that is neither has no mark", () => {
    expect(dueMarkOf("none")).toBeNull();
  });

  it.each([["soft-deleted", "Soft deleted"], ["archived", "Archived"]] as const)("nfr_ux_04 removal %s shows an icon and the word %s", (removal, word) => {
    const shown = removalShown(removal);
    expect(shown.word).toBe(word);
    expect(shown.icon).toBeTruthy();
  });

  it.each([["general", "General"], ["sensitive", "Sensitive"], ["restricted", "Ministerial – restricted"]] as const)(
    "nfr_ux_04 sensitivity %s shows an icon and the word %s", (level, word) => {
      const shown = sensitivityShown(level);
      expect(shown.word).toBe(word);
      expect(shown.icon).toBeTruthy();
    });

  it("fr_030 an unknown value is never shown blank: it takes a word and an icon", () => {
    expect(statusShown("something-else" as never).word).not.toBe("");
    expect(sensitivityShown("odd" as never).word).not.toBe("");
  });
});

describe("TS-28 dates and team words (FR-030)", () => {
  it("fr_030 a due date reads like 27 Nov 2026", () => {
    expect(dueDateWords("2026-11-27")).toBe("27 Nov 2026");
    expect(dueDateWords("2026-12-01")).toBe("1 Dec 2026");
  });

  it("fr_030 a team shows as Network or Retail-facing, never as scope", () => {
    expect(teamWord("network")).toBe("Network");
    expect(teamWord("retail-facing")).toBe("Retail-facing");
  });

  it("fr_030 the word scope appears in none of the display words", () => {
    const words = [
      ...(["open", "in-progress", "done", "cancelled"] as const).map((status) => statusShown(status).word),
      ...(["soft-deleted", "archived"] as const).map((removal) => removalShown(removal).word),
      ...(["general", "sensitive", "restricted"] as const).map((level) => sensitivityShown(level).word),
      teamWord("network"), teamWord("retail-facing"), commitmentTimelineDisplay.kindWord,
    ];
    for (const word of words) expect(word.toLowerCase()).not.toContain("scope");
  });
});

describe("TS-28 the timeline kind (FR-026, F-016 TB-02)", () => {
  it("fr_030 a commitment entry has the commitment icon and the word Commitment", () => {
    expect(commitmentTimelineDisplay).toMatchObject({ icon: "commitments", kindWord: "Commitment" });
  });
});

describe("TS-28 no colour, size or spacing literal in the display files (SC-011)", () => {
  it.each(["commitment-display.ts", "commitment-timeline-display.ts"])("%s holds no colour or pixel literal", (file) => {
    const text = readFileSync(`apps/web/src/features/commitments/${file}`, "utf8").replace(/\/\/.*$/gm, "");
    expect(text).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(text).not.toMatch(/\brgba?\(/);
    expect(text).not.toMatch(/\b\d+(\.\d+)?px\b/);
  });
});
