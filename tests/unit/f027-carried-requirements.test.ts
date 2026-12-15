// F-027 T067 (FR-009, FR-028, FR-031 and the ids below): a requirement F-027 does not build is carried to a named feature
// or person in the hand-off (specs/027-dashboards-and-role-based/sandbox-handoff.md, T068), with the gate it is due at,
// so none is silently dropped. This proves the hand-off is written down; the carrier builds and tests the requirement.
// Same pattern as tests/unit/f019-carried-requirements.test.ts.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const HANDOFF = "specs/027-dashboards-and-role-based/sandbox-handoff.md";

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

const rowFor = (rows: string[][], id: string) => rows.find(([item]) => item.split(/[,\s]+/).includes(id));
const GATE = /\bG[0-7]\b/;

/** Each id carried elsewhere, and what its carrier must name. */
const CARRIED: Array<[string, string]> = [
  ["FS-PRI-05", "F-025"], ["FR-009", "F-025"], ["FS-PRI-03", "F-025"],
  ["FS-MIG-06", "F-033"],
  ["SIM-M365-06", "F-036"], ["SIM-CON-09", "person"],
  ["NFR-INT-11", "T-SBX-01"], ["FR-028", "WVR-PERF-01"],
];

/** Each id that no one builds, and the reason that must be given. */
const NOT_CARRIED: Array<[string, RegExp]> = [
  ["SIM-MCK-03", /code connector/],
  ["SIM-DIR-01", /ADR-F027-01/], ["SIM-DIR-03", /ADR-F027-01/], ["SIM-DIR-05", /ADR-F027-01/],
];

/** What a person must still do or decide, by the id the hand-off must name. */
const FOR_A_PERSON = [
  "T-SBX-00", "T-SBX-01", "T-OBO-01", "DEC-F027-07", "DEC-F027-10", "DEC-F027-11", "OI-01", "OI-02", "gitleaks",
  "OI-F027-01", "OI-F027-02", "OI-F027-03", "OI-F027-04", "OI-F027-05", "E12-03", "OI-06", "OI-09",
];

describe("T067 requirements F-027 carries elsewhere (sandbox-handoff.md)", () => {
  it.each(CARRIED)("%s is carried to %s, with a gate", (id, carrier) => {
    const row = rowFor(tableUnder("Carried to other features and people"), id);
    expect(row, `${id} is not in the hand-off's table of carried requirements`).toBeDefined();
    const [, who, gate] = row!;
    expect(who, id).toContain(carrier);
    expect(gate, id).toMatch(GATE);
  });

  it.each(NOT_CARRIED)("%s is carried to nobody, and says why", (id, reason) => {
    const row = rowFor(tableUnder("Not carried"), id);
    expect(row, `${id} is not in the hand-off's "Not carried" table`).toBeDefined();
    expect(row![1], id).toMatch(reason);
  });

  it("every check left to a person names an owner and a gate", () => {
    const checks = tableUnder("Checks for a person");
    for (const [item, owner, gate] of checks) {
      expect(owner, item).not.toBe("");
      expect(gate, item).toMatch(GATE);
    }
    const named = checks.map(([item]) => item).join(" ");
    for (const id of FOR_A_PERSON) expect(named, id).toContain(id);
  });
});
