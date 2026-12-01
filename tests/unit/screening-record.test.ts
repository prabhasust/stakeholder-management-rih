// Screening record and report text tests for FR-016, FR-017, FR-018 (TS-16, TS-18) and SYN-SAF-12:
// a pack is never marked cleared for a client showcase; the reviewer confirms that later (F-036).
import { describe, expect, it } from "vitest";
import { buildScreeningRecord, renderNameScreenReport } from "../../data/synthetic/screening-record";
import type { RejectionEntry } from "../../data/synthetic/types";

function rejection(personId: string, reason: RejectionEntry["reason"], extra: Partial<RejectionEntry> = {}): RejectionEntry {
  return { personId, rejectedName: `Invented ${personId}`, reason, partialForm: null, collisionKind: null, replacementName: `Next ${personId}`, pairRegeneration: false, ...extra };
}

const rejections: RejectionEntry[] = [
  rejection("GOV-009", "partial", { partialForm: 3, pairRegeneration: true }),
  rejection("EVO-002", "exact"),
  rejection("GOV-009", "collision", { collisionKind: "replacement-matches-list" }),
];

const testListInput = { listKind: "test list" as const, suppliedList: null, namesScreened: 53, rejections, entriesWithNoOrganisation: 0 };
const suppliedInput = { ...testListInput, listKind: "supplied list" as const, suppliedList: { listDate: "2026-11-20", listIdentifier: "0123456789abcdef" } };

describe("FR-016 screening record, test list", () => {
  const record = buildScreeningRecord(testListInput);

  it("marks the list as a test list and the pack as not cleared", () => {
    expect(record).toMatchObject({
      listKind: "test list",
      mark: "screened against a test list only",
      clearedForClientShowcase: false,
      clearanceStatus: "not cleared for a client showcase",
      clearanceCheckedAt: "F-036",
      suppliedList: null,
      result: "passed",
    });
  });

  it("FR-018 counts each reason, and regenerated is rejections plus pair partners", () => {
    expect(record.counts).toEqual({
      namesScreened: 53,
      rejectedTotal: 3,
      rejectedExact: 1,
      rejectedPartial: 1,
      rejectedCollision: 1,
      regenerated: 4,
      entriesWithNoOrganisation: 0,
    });
  });
});

describe("FR-018 name-screen report, test list", () => {
  const report = renderNameScreenReport({ packId: "srih-local-pack", packVersion: "2.0.0" }, buildScreeningRecord(testListInput), rejections);

  it("holds every field of the contract", () => {
    for (const text of [
      "# Name-screen report",
      "SIMULATED DATA - evidence for SYN-SAF-02",
      "| Pack | srih-local-pack 2.0.0 |",
      "| Kind of list | test list |",
      "| Mark | screened against a test list only |",
      "| Clearance | not cleared for a client showcase (checked at F-036) |",
      "| Names screened | 53 |",
      "| Rejected: all reasons | 3 |",
      "| Rejected: exact | 1 |",
      "| Rejected: partial | 1 |",
      "| Rejected: collision | 1 |",
      "| Regenerated | 4 |",
      "| List entries with no organisation | 0 |",
      "| Result | passed |",
      "## Rejected names",
    ]) {
      expect(report).toContain(text);
    }
  });

  it("has one row for each rejected candidate, ordered by person", () => {
    const rows = report.split("\n").filter((line) => /^\| (GOV|EVO)-/.test(line));
    expect(rows).toEqual([
      "| EVO-002 | Invented EVO-002 | exact | - | Next EVO-002 | no |",
      "| GOV-009 | Invented GOV-009 | partial | 3 | Next GOV-009 | yes |",
      "| GOV-009 | Invented GOV-009 | collision | replacement-matches-list | Next GOV-009 | no |",
    ]);
  });
});

describe("FR-018 supplied list record and report", () => {
  const record = buildScreeningRecord(suppliedInput);
  const report = renderNameScreenReport({ packId: "srih-local-pack", packVersion: "2.0.0" }, record, rejections);

  it("has no mark and only one total of rejections", () => {
    expect(record.mark).toBeNull();
    expect(record.counts).toMatchObject({ rejectedTotal: 3, rejectedExact: null, rejectedPartial: null, rejectedCollision: null });
    expect(record.suppliedList).toEqual({ listDate: "2026-11-20", listIdentifier: "0123456789abcdef" });
    expect(record.clearedForClientShowcase).toBe(false);
  });

  it("shows the list date and identifier, one total, and no name or per-reason row", () => {
    expect(report).toContain("| Kind of list | supplied list |");
    expect(report).toContain("| List date | 2026-11-20 |");
    expect(report).toContain("| List identifier | 0123456789abcdef |");
    expect(report).toContain("| Rejected: all reasons | 3 |");
    expect(report).not.toMatch(/Rejected: (exact|partial|collision)/);
    expect(report).not.toContain("## Rejected names");
    expect(report).not.toContain("Invented");
  });
});
