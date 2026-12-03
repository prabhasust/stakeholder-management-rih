// F-010 FR-017, NFR-UX-07, NFR-ARC-10 (FE-26): every colour in the web app comes from a token, never from a value in a screen or stylesheet.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function filesUnder(folder: string, extensions: string[]): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return filesUnder(path, extensions);
    return extensions.some((extension) => path.endsWith(extension)) ? [path] : [];
  });
}

const SOURCES = filesUnder("apps/web/src", [".tsx", ".css"]);
const STYLESHEETS = SOURCES.filter((path) => path.endsWith(".css"));

const NAMED_COLOURS = "red|green|blue|white|black|gray|grey|orange|yellow|purple|pink|brown|navy|teal|silver|maroon|lime|aqua|fuchsia|olive";

describe("no hard-coded colour in the web app", () => {
  it("finds the web app's files", () => {
    expect(SOURCES.length).toBeGreaterThan(5);
    expect(STYLESHEETS.length).toBeGreaterThan(0);
  });

  it("holds no hex colour, rgb(), rgba(), hsl() or hsla() in a .tsx or .css file", () => {
    const found = SOURCES.filter((path) => /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(readFileSync(path, "utf8")));
    expect(found).toEqual([]);
  });

  it("holds no named colour as the value of a colour property in a stylesheet", () => {
    const declaration = new RegExp(`(color|background|background-color|border|border-color|outline|outline-color|fill|stroke)\\s*:[^;{}]*\\b(${NAMED_COLOURS})\\b`, "i");
    const found = STYLESHEETS.filter((path) => declaration.test(readFileSync(path, "utf8")));
    expect(found).toEqual([]);
  });

  it("uses no old --colour- name, which the FS §9.2 names (--color-...) replace", () => {
    const found = SOURCES.filter((path) => readFileSync(path, "utf8").includes("--colour-"));
    expect(found).toEqual([]);
  });
});
