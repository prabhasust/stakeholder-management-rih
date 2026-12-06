// T041 (FR-020, FR-032, FR-033, FS-ASK-05, FS-ASK-07, FS-AIC-02, FS-AIC-03, FS-AIC-05, FS-BRF-04, NFR-AI-02,
// NFR-AI-03, NFR-AI-10): a requirement F-019 does not build is carried to a named feature or person in the hand-off
// (specs/019-assistant-connector-and-ai/sandbox-handoff.md, T037), with the gate it is due at, so none is silently
// dropped. This proves the hand-off is written down; the carrier builds and tests the requirement. Same pattern as
// F-013's tests/unit/f013-carried-requirements.test.ts.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const HANDOFF = "specs/019-assistant-connector-and-ai/sandbox-handoff.md";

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

/** Each id F-019 carries to another feature, and every carrier the task names for it. */
const CARRIED: Array<[string, string[]]> = [
  ["FR-020", ["F-034"]],
  ["FS-ASK-05", ["F-028", "F-029"]],
  ["FS-ASK-07", ["F-028"]], ["NFR-AI-10", ["F-028"]],
  ["FS-AIC-02", ["F-020"]], ["FS-AIC-03", ["F-020"]], ["FS-AIC-05", ["F-020"]],
  ["FS-BRF-04", ["F-030"]],
  ["NFR-AI-02", ["F-036"]], ["NFR-AI-03", ["F-036"]],
];
const GATE = /\bG[0-7]\b/;

describe("T041 requirements F-019 carries elsewhere (sandbox-handoff.md, T037)", () => {
  const rows = tableUnder("Carried to other features");

  it.each(CARRIED)("%s is carried to %s, with a gate", (id, carriers) => {
    const row = rows.find(([item]) => item.split(/[,\s]+/).includes(id));
    expect(row, `${id} is not in the hand-off's "Carried to other features" table`).toBeDefined();
    const [, carrier, gate] = row as string[];
    for (const expected of carriers) expect(carrier, id).toContain(expected);
    expect(gate, id).toMatch(GATE);
  });

  it("every carried row names a feature and a gate, never nobody", () => {
    expect(rows.length).toBeGreaterThanOrEqual(8);
    for (const [item, carrier, gate] of rows) {
      expect(carrier, item).toMatch(/F-0\d\d|person|owner|lead/);
      expect(gate, item).toMatch(GATE);
    }
  });

  it("every check left to a person names an owner and a gate (FR-032 and FR-033 in the sandbox among them)", () => {
    const checks = tableUnder("Checks for a person");
    expect(checks.length).toBeGreaterThanOrEqual(6);
    for (const [item, owner, gate] of checks) {
      expect(owner, item).not.toBe("");
      expect(gate, item).toMatch(GATE);
    }
    const named = checks.map(([item]) => item).join(" ");
    for (const id of ["T-OBO-01", "T-SBX-00", "T-SBX-01", "T-WRT-03", "FR-032", "FR-033"]) expect(named).toContain(id);
  });

  // T043 (FR-014, FR-023, NFR-SEC-A11): the sandbox source of the user's assistant token is not built, so in sandbox
  // the ask route answers 503. T-OBO-01 cannot run until it is, and the hand-off must say so and name who decides.
  it("T-OBO-01 names its precondition: the sandbox on-behalf-of token source is built, with the architect as owner", () => {
    const row = tableUnder("Checks for a person").find(([item]) => item.includes("T-OBO-01"));
    expect(row, "T-OBO-01 is not in the hand-off's checks").toBeDefined();
    const text = (row as string[]).join(" | ");
    expect(text).toContain("Precondition");
    expect(text).toMatch(/sandbox on-behalf-of token source/i);
    expect(text).toContain("[NEEDS CLARIFICATION: which feature builds the product-wide sandbox on-behalf-of token source]");
    expect(text).toMatch(/architect/i);
  });
});
