// F-030 T023 (FR-020, FR-025, FR-035, NFR-SEC-D03): what a briefing file says, in F-027's one export model, so the Word and PDF writers take
// the same content. It is made from the pack the service rebuilt for this request, never from anything the caller sent, so a file cannot
// hold a line the screen would not show. Each line is labelled "From records" or "AI, confirmed".
import type { ConnectorMode } from "../../../../../connectors/shared/types";
import { MARKING_WORDS, type ExportContent } from "../../reports/export-content";
import { BRIEFING_MESSAGES } from "../briefing-messages";
import type { SectionId } from "../caps";
import type { BriefingPackView } from "../pack-view";

export const SECTION_TITLES: Record<SectionId, string> = {
  "relationship-history": "Relationship history", "key-contacts": "Key contacts", "current-issues": "Current issues", "risks": "Risks",
  "approved-positions": "Approved positions", "open-commitments": "Open commitments", "recent-interactions": "Recent interactions", "points-to-note": "Points to note",
};
const FRAME_WORDS: Record<string, string> = {
  "last-6-weeks": "the last 6 weeks", "last-3-months": "the last 3 months", "last-6-months": "the last 6 months", "last-12-months": "the last 12 months", "last-24-months": "the last 24 months",
};
const SIMULATED_WORDS = "SIMULATED DATA";
const FROM_RECORDS = "From records";
/** An AI line reaches a file only once a person confirmed it, and the file says so (FR-020, FR-025). */
const AI_CONFIRMED = "AI, confirmed";

export function briefingExportContentOf(pack: BriefingPackView, mode: ConnectorMode): ExportContent {
  const marking = pack.sensitivity as keyof typeof MARKING_WORDS;
  const header = MARKING_WORDS[marking];
  const notes = [
    `Time frame: ${FRAME_WORDS[pack.timeFrame] ?? pack.timeFrame}.`,
    `Reviewed by ${pack.reviewedBy ?? "the reviewer"} on ${pack.reviewedOn ?? "the day it was reviewed"}.`,
    ...pack.notices.map((notice) => BRIEFING_MESSAGES[notice]),
  ];
  const tables = pack.sections.map((section) => {
    const rows: Array<Array<string | number>> = section.lines.map((line) => [
      line.text, `${line.kind === "ai" ? AI_CONFIRMED : FROM_RECORDS}. ${line.citations.map((citation) => `[${citation.number}] ${citation.title}`).join("; ")}`,
    ]);
    if (section.lines.length === 0 && section.notShown === 0) rows.push(["None recorded.", ""]);
    if (section.notShown > 0) rows.push([`${section.notShown} more lines are not shown. Open the records to see them.`, ""]);
    return { title: SECTION_TITLES[section.id], columns: ["Line", "Where it comes from"], rows };
  });
  return {
    title: `Briefing: ${pack.subject.title}`, notes, header, sensitivity: marking, tables,
    // Not the page's flag: a sandbox file also holds only synthetic data (SIM-DAT-09).
    footer: mode === "live" ? header : `${header} · ${SIMULATED_WORDS}`,
  };
}
