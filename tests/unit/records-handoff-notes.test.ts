// The notes name an owner for everything F-005 leaves to others, and list what a person must still run in
// sandbox mode (T095, T085; FR-003, FR-022, NFR-DAT-05, NFR-DAT-10, NFR-INT-12, NFR-PRV-05, SIM-CON-09, SIM-MCK-02,
// SIM-M365-06, SYN-SEED-06, SYN-CHK-08, FS-REG-01). A reader of the G5 pack finds these without searching the code.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const NOTES = readFileSync("specs/005-record-store-connector-and/implementation-notes.md", "utf8");

/** The text of one `## ` section of the notes. */
function sectionOf(heading: string): string {
  const start = NOTES.indexOf(`## ${heading}`);
  if (start < 0) throw new Error(`The notes have no section "${heading}"`);
  const next = NOTES.indexOf("\n## ", start + 3);
  return NOTES.slice(start, next < 0 ? undefined : next);
}

describe("T095 what F-005 leaves to other features", () => {
  const rows = sectionOf("Left to other features").split("\n").filter((line) => line.startsWith("| "));
  const cells = (line: string): string[] => line.split("|").slice(1, -1).map((cell) => cell.trim());

  it.each([
    "SIM-CON-09", "NFR-INT-12", "SIM-MCK-02", "SYN-SEED-06", "NFR-DAT-05", "NFR-DAT-10",
    "NFR-PRV-05", "FR-022", "SYN-CHK-08", "FS-REG-01", "FR-014 reference rows",
  ])("names an owner for %s", (id) => {
    const row = rows.map(cells).find((columns) => columns[0].includes(id));
    expect(row, `no row for ${id}`).toBeDefined();
    expect(row?.[1].length).toBeGreaterThan(2); // the carrying feature or gate
  });
});

describe("T085 what a person must still run in sandbox mode", () => {
  const handoff = sectionOf("Hand-off: what a person runs in sandbox mode");

  it.each([
    "T-PAR-01", "access rules on the real store", "opinion column security", "seven-year audit retention",
    "encryption at rest", "T-TLS-01", "T-FLT-02",
  ])("lists %s", (item) => {
    expect(handoff.toLowerCase()).toContain(item.toLowerCase());
  });

  it("lists the seven [Confirm] vendor facts of DEC-F005-15", () => {
    for (const fact of [
      "Web API version", "Search request and response shape", "Audit action codes", "request identifier",
      "404 (not 403)", "Service-protection limits", "Associating twice",
    ]) expect(handoff, fact).toContain(fact);
  });

  it("says a person runs the parity suite and that simulated access results are early warning", () => {
    expect(handoff).toMatch(/T-PAR-01[^\n]*person/i);
    expect(handoff.toLowerCase()).toContain("early warning");
  });
});
