// T137 (NFR-SEC-A04, NFR-SEC-A08, NFR-SEC-A10, NFR-SEC-A13, FS-ACC-09, NFR-LIC-02, SYN-GEN-01, SYN-GEN-05, SYN-GEN-07, SYN-SEED-06):
// a requirement this feature does not build is carried to a named owner in implementation-notes.md, so none is silently dropped.
// This proves the hand-off is written down. It does not prove the requirement is met: the owner builds and tests that.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const notes = readFileSync("specs/004-sign-in-with-entra/implementation-notes.md", "utf8");
// Only the T137 table: it ends at the next heading.
const table = notes.slice(notes.indexOf("**T137 carried to other features")).split("\n## ")[0];
const rows = table.split("\n").filter((line) => line.startsWith("|") && !line.startsWith("|---") && !line.startsWith("| Requirement"))
  .map((line) => line.split("|").map((cell) => cell.trim()).filter(Boolean) as [string, string]);

const CARRIED = ["NFR-SEC-A03", "NFR-SEC-A04", "NFR-SEC-A05", "NFR-SEC-A08", "NFR-SEC-A10", "NFR-SEC-A13", "FS-ACC-03", "FS-ACC-04", "FS-ACC-09", "FS-ACC-10",
  "NFR-INT-12", "NFR-LIC-02", "SIM-CON-09", "SIM-MCK-02", "SYN-GEN-01", "SYN-GEN-05", "SYN-GEN-07", "SYN-SEED-06", "FR-012", "FR-032"];

describe("requirements carried to other features or to a person", () => {
  it("names an owner for each carried requirement", () => {
    for (const id of CARRIED) {
      const row = rows.find(([requirement]) => requirement.includes(id));
      expect(row, `${id} is not in the T137 table`).toBeDefined();
      expect((row as [string, string])[1].length, `${id} has no owner`).toBeGreaterThan(0);
    }
  });

  it("names a feature, a document or a person as the owner, never nobody", () => {
    expect(rows.length).toBeGreaterThanOrEqual(12);
    for (const [requirement, owner] of rows) expect(owner, requirement).toMatch(/F-0\d\d|cost-model\.md|Client process|A person|Not used/);
  });
});
