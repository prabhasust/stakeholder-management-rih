// TS-19 PF-01 T-14: a 256 KiB profile is checked in under 5 seconds, and a hostile file does not hang the check.
import { statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkProfileFile } from "../../scripts/profile-check/check-profile";
import { loadFixture, setAt } from "../fixtures/f011/build-profile";
import { newTempFolder } from "../fixtures/f011/run-cli";

function writeIn(folder: string, name: string, text: string): string {
  const file = join(folder, name);
  writeFileSync(file, text);
  return file;
}

describe("TS-19 PF-01 the check is fast and bounded", () => {
  it("checks a synthetic profile of almost 256 KiB in under 5 seconds", () => {
    // Many unknown fields, a long hyphenated token and a long text: the worst shapes for the walkers and the regular expressions.
    const filler: Record<string, string> = {};
    for (let index = 0; index < 3000; index++) filler[`field${index}`] = "a-b ".repeat(10);
    let profile = setAt(loadFixture("ust-internal"), "/environments/0/notes", filler);
    profile = setAt(profile, "/environments/1/hyphens", "a-".repeat(30000));
    const file = writeIn(newTempFolder("f011-perf-"), "big.json", JSON.stringify(profile));
    expect(statSync(file).size).toBeLessThanOrEqual(256 * 1024);
    expect(statSync(file).size).toBeGreaterThan(200 * 1024);

    const started = Date.now();
    const result = checkProfileFile(file);
    expect(Date.now() - started).toBeLessThan(5000);
    expect(result.result).toBe("refused");
  });

  it("refuses a deeply nested file as unreadable, quickly", () => {
    const folder = newTempFolder("f011-deep-");
    const started = Date.now();
    for (const text of ["[".repeat(50000) + "]".repeat(50000), '{"a":'.repeat(20000) + "1" + "}".repeat(20000)]) {
      const result = checkProfileFile(writeIn(folder, "deep.json", text));
      expect(result.reasons.map((reason) => reason.code)).toEqual(["profile-unreadable"]);
    }
    expect(Date.now() - started).toBeLessThan(5000);
  });
});
