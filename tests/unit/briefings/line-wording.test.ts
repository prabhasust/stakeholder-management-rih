// F-030 pr round 16 (rulings 1 to 3): three visible faults on the briefing screens, each with a test that failed before its fix.
// 1. the two headings take the theme font; 2. a position's approval date shows as a date; 3. a line ends in exactly one full stop.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { approvedPositionLines } from "../../../services/bff/src/briefings/sections/linked-records";
import { TEMPLATES } from "../../../services/bff/src/briefings/sections/line-templates";

describe("ruling 1: the briefing headings use the theme font", () => {
  const css = readFileSync("apps/web/src/features/briefings/briefings.css", "utf8");
  const ruleOf = (selector: string) => css.split("\n").find((line) => line.startsWith(selector)) ?? "";

  it("neither heading sets a font family of its own", () => {
    expect(ruleOf(".briefing-title")).not.toBe("");
    expect(ruleOf(".briefing-subject")).not.toBe("");
    expect(ruleOf(".briefing-title")).not.toContain("font-family");
    expect(ruleOf(".briefing-subject")).not.toContain("font-family");
  });

  it("the stylesheet names no serif font", () => {
    expect(css).not.toMatch(/serif/);
  });
});

describe("ruling 2: an approval date shows as a date", () => {
  it("a version approved at a time shows the date part only", () => {
    const world = {
      ask: { kind: "issue" },
      positionsOfIssue: [{ id: "p1", title: "Fake pos", currentApprovedVersion: "v1" }],
      versions: new Map([["v1", { id: "v1", versionNumber: 2, approvedOn: "2026-09-21T09:00:00.000Z", body: "Fake body" }]]),
    };
    const [line] = approvedPositionLines(world as never);
    expect(line.text).toContain("approved 2026-09-21:");
    expect(line.text).not.toContain("T09:00");
  });

  it("a due date and a review date that hold a time show the date part only", () => {
    expect(TEMPLATES.COMMITMENT("Fake", "Fake owner", "2026-09-21T09:00:00.000Z")).toContain("due 2026-09-21.");
    expect(TEMPLATES["POINT-OVERDUE"]("Fake", "2026-09-21T09:00:00.000Z")).toContain("due 2026-09-21.");
    expect(TEMPLATES["POINT-REVIEW"]("Fake", "2026-09-21T09:00:00.000Z")).toContain("review date 2026-09-21.");
  });
});

describe("ruling 3: a line ends in exactly one full stop", () => {
  it("a state of play that already ends in a full stop gets no second one", () => {
    const text = TEMPLATES.ISSUE("Fake", "fake", "Waiting on reply.");
    expect(text.endsWith("reply.")).toBe(true);
    expect(text).not.toContain("..");
  });

  it("a state of play with no full stop gets one", () => {
    expect(TEMPLATES.ISSUE("Fake", "fake", "Waiting on reply").endsWith("reply.")).toBe(true);
  });

  it("a question mark or exclamation mark is left as it is", () => {
    expect(TEMPLATES.ISSUE("Fake", "fake", "Is it done?").endsWith("done?")).toBe(true);
    expect(TEMPLATES.ISSUE("Fake", "fake", "Done!").endsWith("Done!")).toBe(true);
  });

  it("a risk level and a person's role that end in a full stop show one", () => {
    expect(TEMPLATES.RISK("Fake", 9, "Level.")).not.toContain("..");
    expect(TEMPLATES["KC-PERSON"]("Fake Name", "Fake title.", [])).not.toContain("..");
    expect(TEMPLATES["KC-PERSON"]("Fake Name", undefined, ["Fake role."])).not.toContain("..");
  });
});
