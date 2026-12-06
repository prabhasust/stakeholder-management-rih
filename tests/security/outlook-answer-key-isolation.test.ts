// F-017 T020 (T-KEY-02; FR-037, US5-s6, SYN-KEY-04): the hub, both Outlook mocks, both connectors and the gateways
// never import or read the answer key. A scan of the source: no import of it and no path naming its folder.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const FOLDERS = ["services/bff/src", "mocks/outlook-mail", "mocks/outlook-calendar", "connectors/outlook-mail", "connectors/outlook-calendar"];
const ANSWER_KEY = /answer-key\/|answer-key\.json|-answer-key["']/;

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|js|mjs|cjs|json)$/.test(name) ? [path] : [];
  });
}

describe("T-KEY-02 nothing on the hub or mock side reads the answer key", () => {
  it("finds the folders it scans, including both Outlook mocks and the gateways' home", () => {
    for (const folder of ["services/bff/src", "mocks/outlook-mail", "mocks/outlook-calendar"]) expect(sourceFiles(folder).length, folder).toBeGreaterThan(0);
  });

  it("has no import of, or file path to, data/synthetic/answer-key in any scanned file", () => {
    const offenders = FOLDERS.flatMap(sourceFiles).filter((file) => ANSWER_KEY.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
