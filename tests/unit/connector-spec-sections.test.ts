// T101 (documentation check; FR-025, NFR-002, SIM-CON-02, SIM-CON-06, US4-15): each connector specification has its
// twelve sections, and the one for CON-14 states the rules the client must keep. A section that is missing or renamed
// fails here, so a reader looking for it never finds a gap.
// The audit and labels specification (CON-12) and its mock's are written by T095 and listed here too.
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

const CONNECTOR_SPECS = ["connectors/audit-labels/SPEC.md", "connectors/security-monitoring/SPEC.md", "connectors/privileged-access/SPEC.md"];
const MOCK_SPECS = ["mocks/sys-010-audit-labels/SPEC.md", "mocks/sys-011-security-monitoring/SPEC.md", "mocks/sys-012-privileged-access/SPEC.md"];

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

describe("the CON-12 specification states the OD-3 decisions (convergence feedback 1, decisions 1 to 6; SIM-M365-05)", () => {
  const text = readFileSync("connectors/audit-labels/SPEC.md", "utf8");
  const mockText = readFileSync("mocks/sys-010-audit-labels/SPEC.md", "utf8");

  it("names the two application audit permissions and never the broad one", () => {
    expect(text).toContain("AuditLogsQuery-SharePoint.Read.All");
    expect(text).toContain("AuditLogsQuery-Entra.Read.All");
    expect(text).toMatch(/never `AuditLogsQuery\.Read\.All`/);
    expect(text).not.toMatch(/Sites\.Selected|RecordsManagement|InformationProtectionPolicy/);
  });

  it("says labels are applied and read delegated, for the signed-in user, with no application file permission", () => {
    expect(text).toContain("Files.ReadWrite.All");
    expect(text).toContain("Files.Read.All");
    expect(text).toMatch(/delegated/i);
    expect(text).toMatch(/no application file permission/i);
  });

  it("says the two label lists are settings and no Graph read, and the assign call is metered with a cap", () => {
    expect(text).toMatch(/sensitivity label list[^\n]*setting/i);
    expect(text).toMatch(/retention label list[^\n]*setting/i);
    expect(text).toContain("0.00185");
    expect(text).toContain("monthlyLabelCallCap");
  });

  it("says the hub never applies a retention label that declares a record, and lists what the simulation cannot prove", () => {
    expect(text).toMatch(/never applies a retention label that declares a record/);
    const cannotProve = text.slice(text.indexOf("## 10. What the simulation cannot prove"), text.indexOf("## 11. Operations"));
    expect(cannotProve.length).toBeGreaterThan(100);
  });

  it("leaves the certification checklist for a person: nothing is ticked", () => {
    expect(text.slice(text.indexOf("## 12. Certification checklist"))).not.toMatch(/- \[[xX]\]/);
  });

  it("the mock specification has a 'Leaves out' statement (SIM-M365-05) and states the token kind and the metered count", () => {
    expect(mockText).toMatch(/Leaves out[^\n]*SIM-M365-05/);
    expect(mockText).toContain("x-mock-token-kind");
    expect(mockText).toContain("labelAssignCalls");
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
