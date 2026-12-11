// T071 (FR-019, SIM-CON-09, NFR-INT-12, FS-R2-05, NFR-PRV-01): a requirement F-037 does not build, or builds only in part,
// is carried to a named feature or person in the hand-off (specs/037-public-feeds-and-consultation/sandbox-handoff.md,
// T070), with the gate it is due at, so none is silently dropped. This proves the hand-off is written down; the carrier
// builds and tests the requirement. Same pattern as F-019's tests/unit/f019-carried-requirements.test.ts.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const HANDOFF = "specs/037-public-feeds-and-consultation/sandbox-handoff.md";

/** The rows of the table under one heading: each row's cells, without the header and the divider. */
function tableUnder(heading: string): string[][] {
  const text = existsSync(HANDOFF) ? readFileSync(HANDOFF, "utf8") : "";
  const start = text.indexOf(`## ${heading}`);
  if (start < 0) return [];
  const section = text.slice(start).split("\n## ")[0];
  return section.split("\n")
    .filter((line) => line.startsWith("|") && !line.startsWith("|---"))
    .slice(1)
    .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()));
}

/** Each id the hand-off carries elsewhere, and a word of every carrier the row must name for it. */
const CARRIED: Array<[string, string[]]> = [
  ["FR-019", ["person"]], ["SIM-MCK-09", ["person"]], ["SIM-SBX-03", ["person"]], ["SIM-PRN-09", ["person"]], ["NFR-002", ["person"]],
  ["SIM-CON-09", ["Tech lead"]], ["NFR-INT-12", ["Tech lead"]],
  ["SIM-CON-07", ["person"]], ["SIM-CON-08", ["person"]],
  ["SIM-MCK-02", ["F-011"]],
  ["SIM-M365-01", ["F-017", "F-032"]], ["SIM-M365-06", ["F-036"]],
  ["SYN-SEED-06", ["F-019"]], ["NFR-AI-08", ["F-019"]],
  ["FS-R2-05", ["Product owner"]], ["OI-01", ["Product owner"]], ["OI-05", ["Product owner"]],
  ["FS-R2-14", ["F-044"]], ["NFR-PRV-01", ["F-044"]],
  ["FS-R2-19", ["F-045"]],
  ["BI-21", ["F-047"]], ["NFR-AVL-11", ["F-012"]],
  ["NFR-INT-02", ["person"]],
  ["OI-02", ["Product owner", "Catalogue owner"]], ["OI-03", ["Client"]], ["OI-04", ["Catalogue owner", "Compliance owner"]],
  ["RF-F037-01", ["Compliance owner"]], ["DEC-F037-20", ["F-045"]],
];
const GATE = /\bG[0-7]\b/;

describe("T071 requirements F-037 carries elsewhere (sandbox-handoff.md, T070)", () => {
  const rows = tableUnder("Carried elsewhere");

  it.each(CARRIED)("%s is carried to a named carrier, with a gate", (id, carriers) => {
    const row = rows.find(([item]) => item.split(/[,\s]+/).includes(id));
    expect(row, `${id} is not in the hand-off's "Carried elsewhere" table`).toBeDefined();
    const [, carrier, gate] = row as string[];
    for (const expected of carriers) expect(carrier, id).toContain(expected);
    expect(gate, id).toMatch(GATE);
  });

  it("every carried row names a feature, an owner or a person, and a gate, never nobody", () => {
    expect(rows.length).toBeGreaterThanOrEqual(15);
    for (const [item, carrier, gate] of rows) {
      expect(carrier, item).toMatch(/F-0\d\d|person|owner|lead|Client/);
      expect(gate, item).toMatch(GATE);
    }
  });

  it("the checks left to a person (CON-15 and CON-16 section 12) each name an owner and a gate", () => {
    const checks = tableUnder("Checks for a person");
    expect(checks.length).toBeGreaterThanOrEqual(8);
    for (const [item, owner, gate] of checks) {
      expect(owner, item).not.toBe("");
      expect(gate, item).toMatch(GATE);
    }
    const named = checks.map(([item]) => item).join(" ");
    for (const id of ["CON-15 §12", "CON-16 §12", "NFR-INT-04", "OI-04", "RF-F037-01", "SIM-SBX-03"]) expect(named).toContain(id);
  });

  it("the hand-off says no sandbox exists and that nothing in it was done by the agent", () => {
    const text = existsSync(HANDOFF) ? readFileSync(HANDOFF, "utf8") : "";
    expect(text).toMatch(/no sandbox/i);
    expect(text).toMatch(/agent did none of it/i);
  });
});
