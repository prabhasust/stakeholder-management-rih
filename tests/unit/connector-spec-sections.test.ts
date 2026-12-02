// T101 (documentation check; FR-025, NFR-002, SIM-CON-02, SIM-CON-06, US4-15): each connector specification has its
// twelve sections, and the one for CON-14 states the rules the client must keep. A section that is missing or renamed
// fails here, so a reader looking for it never finds a gap.
// The audit and labels specification (CON-12) is written by T095, which is held, so it is not in this list yet.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const CONNECTOR_SECTIONS = [
  "1. Identity",
  "2. Pattern and port",
  "3. Operations",
  "4. Authentication and permissions",
  "5. Data",
  "6. Limits and behaviour",
  "7. Errors",
  "8. Modes",
  "9. Tests",
  "10. What the simulation cannot prove",
  "11. Operations",
  "12. Certification checklist",
];

const MOCK_SECTIONS = [
  "1. Identity",
  "2. Operations offered",
  "3. State and seed",
  "4. Access copy",
  "5. Fault modes",
  "6. What this mock leaves out",
  "7. Safety checks",
  "8. Tests",
];

const CONNECTOR_SPECS = ["connectors/security-monitoring/SPEC.md", "connectors/privileged-access/SPEC.md"];
const MOCK_SPECS = ["mocks/sys-011-security-monitoring/SPEC.md", "mocks/sys-012-privileged-access/SPEC.md"];

/** The `## ` headings of a document, in order, without the heading marker or any trailing note after a dash. */
function headingsOf(path: string): string[] {
  return readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .map((line) => line.slice(3).split(" (")[0].split(" — ")[0].trim());
}

describe("connector specifications have the twelve sections", () => {
  it.each(CONNECTOR_SPECS)("%s", (path) => {
    expect(headingsOf(path)).toEqual(CONNECTOR_SECTIONS);
  });
});

describe("mock specifications have their eight sections", () => {
  it.each(MOCK_SPECS)("%s", (path) => {
    expect(headingsOf(path)).toEqual(MOCK_SECTIONS);
  });
});

describe("the CON-14 specification states what the client must keep (D-Q11, D-APR)", () => {
  const text = readFileSync("connectors/privileged-access/SPEC.md", "utf8");

  it("says the client's tool MUST NOT also forward elevation events, or must add a dedupe rule keyed on the elevation request", () => {
    expect(text).toContain("MUST NOT also forward");
    expect(text).toMatch(/dedupe rule in that tool keyed on the elevation request/);
  });

  it("lists the approval checks the hub makes, and says the tool's own check is not trusted", () => {
    for (const check of ["approver group", "support group", "the requester", "hub's own clock"]) expect(text).toContain(check);
    expect(text).toMatch(/even one the tool let through/);
  });

  it("marks the read of refused attempts as Proposed", () => {
    expect(text).toMatch(/refused approval attempts[^\n]*\*\*Proposed\*\*|\*\*Proposed\*\*[^\n]*refused approval attempts/i);
  });

  it("leaves the certification checklist for a person: nothing is ticked", () => {
    const checklist = text.slice(text.indexOf("## 12. Certification checklist"));
    expect(checklist).not.toMatch(/- \[[xX]\]/);
  });
});
