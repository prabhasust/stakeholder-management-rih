// T036, T037 (FS-INT-04, FS-MIG-06, FS-RPT-06, NFR-PERF-01, NFR-PERF-09, SYN-TIM-01, FS-ROL-01, FS-ACC-10, FR-029):
// a requirement F-013 does not build is carried to a named later feature in its release notes, so none is silently
// dropped. This proves the hand-off is written down. It does not prove the requirement is met: the owner builds and
// tests that. Same pattern as F-004's tests/unit/carried-requirements.test.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const notes = readFileSync("docs/release-notes/F-013.md", "utf8");
// Only the hand-off table: it ends at the next heading.
const table = notes.slice(notes.indexOf("## Not built here")).split("\n## ")[0];
const rows = table.split("\n")
  .filter((line) => line.startsWith("|") && !line.startsWith("|---") && !line.startsWith("| Item"))
  .map((line) => line.split("|").map((cell) => cell.trim()).filter(Boolean) as [string, string]);

/** Each carried requirement and the feature the spec hands it to. */
const CARRIED: Array<[string, string]> = [
  ["FR-029", "F-016"], ["FS-INT-04", "F-016"], ["SYN-TIM-01", "F-016"],
  ["FS-ROL-01", "F-015"],
  ["FS-RPT-06", "F-027"],
  ["FS-MIG-06", "F-033"],
  ["NFR-PERF-01", "F-036"], ["NFR-PERF-09", "F-036"],
  ["FS-ACC-10", "F-008"],
  ["GAP-F013-01", "F-014"],
  ["OI-F013-04", "F-011"],
];

describe("requirements F-013 carries to later features", () => {
  it.each(CARRIED)("%s is carried to %s", (id, owner) => {
    const row = rows.find(([item]) => item.includes(id));
    expect(row, `${id} is not in the release notes' hand-off table`).toBeDefined();
    expect((row as [string, string])[1]).toBe(owner);
  });

  it("names a feature as the owner of every row, never nobody", () => {
    expect(rows.length).toBeGreaterThanOrEqual(8);
    for (const [item, owner] of rows) expect(owner, item).toMatch(/^F-0\d\d$/);
  });
});
