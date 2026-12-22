// F-030 T014 (FR-037, FR-008, BRU-004; data-model section 4): Relationship history from records, used whenever no AI line is shown
// in it (the reader's role, the switch, the assistant, or the interim gate while DEC-F030-03 is open). It is built from the same
// confirmed interactions as the "Recent interactions" section, already counted after access filtering, so the two can never disagree.
// "None recorded" comes only from an empty list: the reader may open no interaction in the time frame, or the pack has no path
// to interactions (an organisation).
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import { CAPS } from "../caps";
import type { BuiltLine } from "../pack-types";
import { TEMPLATES } from "./line-templates";
import { byText, sourceOf } from "./sources";

const dayOf = (row: StoredRecord) => String(row.occurredAt ?? "").slice(0, 10);

/** The first and latest contact and a count for each type. `inFrame` is newest first. A count cites the newest ten it counted. */
export function historyFromRecordsLines(inFrame: readonly StoredRecord[]): BuiltLine[] {
  if (inFrame.length === 0) return [];
  const oldest = inFrame[inFrame.length - 1];
  const newest = inFrame[0];
  const types = [...new Set(inFrame.map((row) => String(row.interactionType)))].sort(byText);
  return [
    { templateId: "HISTORY-FIRST", text: TEMPLATES["HISTORY-FIRST"](dayOf(oldest), oldest.interactionType, oldest.subject), sources: [sourceOf("interaction", oldest)] },
    { templateId: "HISTORY-LATEST", text: TEMPLATES["HISTORY-LATEST"](dayOf(newest), newest.interactionType, newest.subject), sources: [sourceOf("interaction", newest)] },
    ...types.map((type) => {
      const counted = inFrame.filter((row) => row.interactionType === type);
      return { templateId: "HISTORY-COUNT", text: TEMPLATES["HISTORY-COUNT"](counted.length, type), sources: counted.slice(0, CAPS.citationsPerLine).map((row) => sourceOf("interaction", row)) };
    }),
  ];
}
