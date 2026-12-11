// F-027 T037 (ADR-F027-01, NFR-INT-06, SIM-DIR-01): the web app never calls the reporting service and embeds no
// report, so SIM-DIR-01, SIM-DIR-03 and SIM-DIR-05 have nothing to apply to. The hub draws every view from its own
// backend's reply.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const WEB_ROOT = "apps/web";
const SOURCE_FILE = /\.(ts|tsx|js|jsx|html|css|json|webmanifest)$/;

function webFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" || entry.name === "dist" ? [] : webFiles(path);
    return SOURCE_FILE.test(entry.name) ? [path] : [];
  });
}

const FORBIDDEN: Array<[string, RegExp]> = [
  ["a reporting service address or product name", /powerbi|power bi/i],
  ["an embedded frame", /<iframe|createElement\(["']iframe["']\)/i],
  ["the reporting query interface", /executeQueries/i],
  ["the reporting connector or its mock", /connectors\/reports|mocks\/reports|:3449\b/],
];

describe("T-DIR-01 the web app has no direct call to the reporting service", () => {
  const files = webFiles(WEB_ROOT);

  it("checked real files (zero checked files would pass by accident)", () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it.each(FORBIDDEN)("holds %s in no file", (_what, pattern) => {
    expect(files.filter((file) => pattern.test(readFileSync(file, "utf8")))).toEqual([]);
  });

  it("depends on no reporting or embedding package", () => {
    const manifest = JSON.parse(readFileSync("package.json", "utf8")) as Record<string, Record<string, string> | undefined>;
    const packages = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });

    expect(packages.length).toBeGreaterThan(0);
    expect(packages.filter((name) => /powerbi/i.test(name))).toEqual([]);
  });
});
