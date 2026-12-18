// F-052 T028 (TS-17; FR-016): later features read design/design-system.md before they draw a screen, so its sections 1
// to 13 must describe theme version 3 and the breakpoints the app really has. Section 0 is the owner's own record and is
// not read here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const document = readFileSync("design/design-system.md", "utf8");
const fromSection1 = document.slice(document.indexOf("\n## 1. "));

/** The text of one numbered section, from its heading to the next one. */
const section = (number: number) => fromSection1.split(/\n(?=## \d+\. )/).find((part) => part.startsWith(`## ${number}. `) || part.startsWith(`\n## ${number}. `)) ?? "";

/** Widths written as a breakpoint: "at N px and over", "under N px" or "N to M px". */
function breakpoints(text: string): number[] {
  const flat = text.replace(/\s+/g, " ");
  const patterns = [/at (\d+) px and over/g, /[Uu]nder (\d+) px/g, /(\d+) to (\d+) px/g];
  return patterns.flatMap((pattern) => [...flat.matchAll(pattern)].flatMap((match) => match.slice(1).map(Number)));
}

describe("design/design-system.md, sections 1 to 13, describes theme version 3", () => {
  it.each([/(?<!sans-)serif/i, /amber/i, /\bmint\b/i, /deep green/i])("holds no version 2 word %s", (word) => {
    const lines = fromSection1.split("\n").filter((line) => word.test(line));
    expect(lines).toEqual([]);
  });

  it("names the version 3 target as the acceptance picture", () => {
    expect(section(1)).toContain("specs/052-theme-version-3-light/design/target.html");
  });

  it("states the breakpoints 768 and 1200 px in the layout section", () => {
    expect(breakpoints(section(4))).toEqual(expect.arrayContaining([768, 1200]));
  });

  it("names no other breakpoint", () => {
    // 767 and 1199 are the tops of the two ranges.
    expect(breakpoints(fromSection1).filter((width) => ![768, 1200, 767, 1199].includes(width))).toEqual([]);
  });
});
