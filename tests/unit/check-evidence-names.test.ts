// F-052 T030 (TS-15; FR-025, NFR-SEC-D07): the evidence check. It must fail on a name that is not in the synthetic cast,
// in a picture's list of names or in the design target, and on a screen with too few pictures.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pictureProblems, readCast, targetProblems } from "../../scripts/check-evidence-names";

const cast = readCast();
const TARGET = readFileSync("specs/052-theme-version-3-light/design/target.html", "utf8");
const KNOWN = "Adele Garrick";

/** A folder holding `pictures` pictures of one screen, each with the same names beside it. */
function evidence(screen: string, pictures: number, names: string[]): string {
  const folder = mkdtempSync(join(tmpdir(), "f052-evidence-"));
  for (let number = 0; number < pictures; number += 1) {
    writeFileSync(join(folder, `${screen}-set${number}-390.png`), "");
    writeFileSync(join(folder, `${screen}-set${number}-390.names.json`), JSON.stringify(names));
  }
  return folder;
}

describe("the evidence check", () => {
  it("reads the cast from the seeds", () => {
    expect(cast.has(KNOWN)).toBe(true);
    expect(cast.has("Wilhelmina Nobody")).toBe(false);
  });

  it("passes six pictures that show only the cast, and three of the More panel", () => {
    expect(pictureProblems(evidence("shell-home", 6, [KNOWN]), ["shell-home"], cast)).toEqual([]);
    expect(pictureProblems(evidence("shell-more-panel", 3, [KNOWN]), ["shell-more-panel"], cast)).toEqual([]);
  });

  it("fails on a planted name that is not in the cast", () => {
    const folder = evidence("shell-home", 6, [KNOWN, "Wilhelmina Nobody"]);
    expect(pictureProblems(folder, ["shell-home"], cast)).toContain("shell-home-set0-390: \"Wilhelmina Nobody\" is not in the cast");
  });

  it("fails on a screen with fewer pictures than required", () => {
    expect(pictureProblems(evidence("shell-home", 5, [KNOWN]), ["shell-home"], cast)).toEqual(["shell-home: 5 pictures, 6 required"]);
  });

  it("passes the design target as drawn", () => {
    expect(targetProblems(TARGET, cast)).toEqual([]);
  });

  it("fails on an unknown name planted in a copy of the target", () => {
    expect(targetProblems(TARGET.replaceAll(KNOWN, "Wilhelmina Nobody"), cast)).toContain("target.html: \"Wilhelmina Nobody\" is not in the cast");
  });

  it("fails when a part of the target that should name a person is not found", () => {
    expect(targetProblems(TARGET.replaceAll("rec-name", "renamed"), cast)).toContain("target.html: no name found for rec-name");
  });
});
