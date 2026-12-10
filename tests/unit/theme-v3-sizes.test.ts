// F-052 T004 (TS-18; FR-004, FR-011; research R-16): no length in the web app is written in a text-relative unit.
// `em`, `ex`, `ch` and `lh` shrink with the text, so the 12px theme would move the layout wherever one is used.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** A number followed by a text-relative unit. `rem` follows the browser's own size, not ours, so it is allowed. */
const TEXT_RELATIVE = /(?<![\w#-])(\d*\.?\d+)(em|ex|ch|lh)\b/g;

function stylesheets(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return stylesheets(path);
    return entry.name.endsWith(".css") ? [path] : [];
  });
}

function textRelativeLengths(css: string): string[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...withoutComments.matchAll(TEXT_RELATIVE)].map((match) => match[0]);
}

describe("sizes that follow the text size", () => {
  it("finds a text-relative length, and leaves rem, comments and colours alone", () => {
    expect(textRelativeLengths("a { width: 11ch; margin: 0.5em; gap: 1rem; color: #1ch; } /* 2em */")).toEqual(["11ch", "0.5em"]);
  });

  it("finds none in apps/web/src", () => {
    const found = stylesheets("apps/web/src").flatMap((path) => textRelativeLengths(readFileSync(path, "utf8")).map((length) => `${path}: ${length}`));
    expect(found).toEqual([]);
  });
});
