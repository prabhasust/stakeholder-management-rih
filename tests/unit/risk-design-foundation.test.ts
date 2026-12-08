// F-023 T041 (TS-28 unit part; FR-030): the risk screens are built from the shared design foundation. No colour, size
// or spacing is written as a literal under the risk screens, and no risk style rule restyles a shared part.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const FOLDER = "apps/web/src/features/risks";
const SHARED_STYLES = ["apps/web/src/shared/components", "apps/web/src/shared/theme-components", "apps/web/src/shared/records", "apps/web/src/shared/theme"];

const filesIn = (folder: string, pattern: RegExp): string[] =>
  (existsSync(folder) ? readdirSync(folder).filter((name) => pattern.test(name)).map((name) => join(folder, name)) : []);

const withoutComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** A colour written as a value, or a length in pixels or relative units. One pixel is allowed: it draws a border line. */
const literalsIn = (text: string): string[] =>
  withoutComments(text).match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(|\b(?!1px)\d+(?:\.\d+)?(?:px|rem|em)\b/g) ?? [];

/** The class names a style sheet's selectors name. */
const classesIn = (css: string): string[] =>
  [...withoutComments(css).matchAll(/([^{}]+)\{/g)].flatMap((rule) => [...rule[1].matchAll(/\.([a-zA-Z][\w-]*)/g)].map((match) => match[1]));

describe("TS-28 the risk screens use the design foundation (FR-030)", () => {
  it("fr_030 the checks find a planted literal and a planted restyle, so they can fail", () => {
    expect(literalsIn(".x { color: #ff0000; margin: 12px; border: 1px solid var(--a); }")).toEqual(["#ff0000", "12px"]);
    expect(classesIn(".theme-card .risk-x { margin: 0; }")).toEqual(["theme-card", "risk-x"]);
  });

  it("fr_030 the folder holds screens", () => {
    expect(filesIn(FOLDER, /Page\.tsx$|Form\.tsx$/).length).toBeGreaterThanOrEqual(2);
  });

  it("fr_030 no colour, size or spacing literal under the risk screens", () => {
    const found = filesIn(FOLDER, /\.(tsx|css)$/).filter((file) => !file.includes(".test."))
      .flatMap((file) => literalsIn(readFileSync(file, "utf8")).map((literal) => `${file}: ${literal}`));
    // A media query cannot read a custom property, so the two layout breakpoints are the one literal allowed.
    expect(found.filter((entry) => !/\.css: (767px|1023px)$/.test(entry))).toEqual([]);
  });

  it("fr_030 no risk style rule targets a shared part's class", () => {
    const shared = new Set(SHARED_STYLES.flatMap((folder) => filesIn(folder, /\.css$/)).flatMap((file) => classesIn(readFileSync(file, "utf8"))));
    expect(shared.size).toBeGreaterThan(20);
    const found = filesIn(FOLDER, /\.css$/).flatMap((file) =>
      classesIn(readFileSync(file, "utf8")).filter((name) => shared.has(name)).map((name) => `${file}: .${name}`));
    expect(found).toEqual([]);
  });
});
