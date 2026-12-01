// Screening record and name-screen report text for FR-016 to FR-019 and SYN-SAF-12.
// The report is fully decided by the record and the rejections, so two builds with the same inputs match.
import type { RejectionEntry, ScreeningRecord } from "./types";

export interface ScreeningRecordInput {
  listKind: "test list" | "supplied list";
  suppliedList: { listDate: string; listIdentifier: string } | null;
  namesScreened: number;
  rejections: readonly RejectionEntry[];
  entriesWithNoOrganisation: number;
}

/** Builds the record held in the pack. The clearance fields are constants: no input can change them (FR-017). */
export function buildScreeningRecord(input: ScreeningRecordInput): ScreeningRecord {
  const isTestList = input.listKind === "test list";
  const countOf = (reason: RejectionEntry["reason"]): number | null =>
    isTestList ? input.rejections.filter((rejection) => rejection.reason === reason).length : null;
  const pairPartners = input.rejections.filter((rejection) => rejection.pairRegeneration).length;
  return {
    listKind: input.listKind,
    mark: isTestList ? "screened against a test list only" : null,
    clearedForClientShowcase: false,
    clearanceStatus: "not cleared for a client showcase",
    clearanceCheckedAt: "F-036",
    suppliedList: isTestList ? null : input.suppliedList,
    counts: {
      namesScreened: input.namesScreened,
      rejectedTotal: input.rejections.length,
      rejectedExact: countOf("exact"),
      rejectedPartial: countOf("partial"),
      rejectedCollision: countOf("collision"),
      regenerated: input.rejections.length + pairPartners,
      entriesWithNoOrganisation: input.entriesWithNoOrganisation,
    },
    result: "passed",
  };
}

/** Renders name-screen-report.md (contracts/name-screen-report.md). A supplied list gets counts only. */
export function renderNameScreenReport(pack: { packId: string; packVersion: string }, record: ScreeningRecord, rejections: readonly RejectionEntry[]): string {
  const isTestList = record.listKind === "test list";
  const counts = record.counts;
  const rows: Array<[string, string | number]> = [
    ["Pack", `${pack.packId} ${pack.packVersion}`],
    ["Kind of list", record.listKind],
    ["Mark", record.mark ?? "-"],
  ];
  if (record.suppliedList) rows.push(["List date", record.suppliedList.listDate], ["List identifier", record.suppliedList.listIdentifier]);
  rows.push(["Clearance", `${record.clearanceStatus} (checked at ${record.clearanceCheckedAt})`]);
  rows.push(["Names screened", counts.namesScreened], ["Rejected: all reasons", counts.rejectedTotal]);
  if (isTestList) {
    rows.push(["Rejected: exact", counts.rejectedExact ?? 0], ["Rejected: partial", counts.rejectedPartial ?? 0], ["Rejected: collision", counts.rejectedCollision ?? 0]);
  }
  rows.push(["Regenerated", counts.regenerated], ["List entries with no organisation", counts.entriesWithNoOrganisation], ["Result", record.result]);

  const lines = ["# Name-screen report", "", "SIMULATED DATA - evidence for SYN-SAF-02", "", "| Field | Value |", "|---|---|"];
  for (const [field, value] of rows) lines.push(`| ${field} | ${value} |`);
  if (isTestList) lines.push("", "## Rejected names", "", ...rejectionTable(rejections));
  return `${lines.join("\n")}\n`;
}

function rejectionTable(rejections: readonly RejectionEntry[]): string[] {
  const header = ["| Person | Rejected name | Reason | Form or kind | Replacement | Pair regenerated |", "|---|---|---|---|---|---|"];
  // Array.sort is stable, so candidates of one person keep their order.
  const ordered = [...rejections].sort((first, second) => (first.personId < second.personId ? -1 : first.personId > second.personId ? 1 : 0));
  const rows = ordered.map((rejection) => {
    const formOrKind = String(rejection.partialForm ?? rejection.collisionKind ?? "-");
    return `| ${rejection.personId} | ${rejection.rejectedName} | ${rejection.reason} | ${formOrKind} | ${rejection.replacementName} | ${rejection.pairRegeneration ? "yes" : "no"} |`;
  });
  return [...header, ...rows];
}
