// F-030 (FR-010, FR-018, FR-020; data-model sections 6 and 7; research R-02): the AI lines of a sealed pack, rebuilt for an action, a review or
// an export. The seal holds no wording, only each line's id, state, type, digest and the records it cites. So the sources are read again as the
// user (F-019's source check), and a line whose source now fails is dropped whole, with the denied entry that raises the alert. The wording
// comes from outside the seal: an edit is given in the request, an export brings the texts of its confirmed lines (checked against the digest),
// and any other reply says only that the words stay on the person's screen, which keeps them (the page merges by line id).
import { checkSources } from "../assistant/source-check";
import type { RegisterReader } from "../register/register-reads";
import { aiLineDepsOf } from "./ai-line-deps";
import { builtLineOf } from "./ai-lines";
import type { BriefingDoorCall, BriefingDoorServices } from "./briefing-doors";
import { SOURCE_TABLES, type BuiltLine, type Source, type SourceTable } from "./pack-types";
import type { SealLine, SealPayload } from "./seal";

/** What a reply holds in place of an AI line's words when the service has none to give. The page keeps its own words for that line. */
export const AI_WORDS_ON_YOUR_SCREEN = "The words of this AI statement stay on your screen.";
// The page (apps/web/src/features/briefings/hooks/keep-ai-words.ts) holds the same text and swaps in its own words for that line id.

/** The records a sealed line cites, as the seal lists them: indexes into `drawnOn` read in the fixed table order. */
export function citedRecordsOf(sealed: SealPayload, line: SealLine): Array<{ table: SourceTable; id: string }> {
  const flat = SOURCE_TABLES.flatMap((table) => (sealed.drawnOn[table] ?? []).map((id) => ({ table, id })));
  return line.sources.flatMap((index) => flat[index] ?? []);
}

export interface RebuiltAiLines {
  lines: BuiltLine[];
  /** True when the seal holds at least one relationship summary, so relationship history is the AI lines whatever happens to them now. */
  heldSummary: boolean;
  /** A sealed line was dropped because a source it cites now fails the user's access. */
  droppedAny: boolean;
  /** An entry could not be written for a dropped line: the caller answers 503. */
  logFailed: boolean;
}

/** `textOf` gives the words for a line, or nothing when the service has none (the placeholder is used). */
export async function rebuildAiLines(
  services: BriefingDoorServices, call: BriefingDoorCall, reader: RegisterReader, sealed: SealPayload, textOf: (line: SealLine) => string | undefined,
): Promise<RebuiltAiLines> {
  const sealedAi = sealed.lines.filter((line) => line.kind === "ai" && line.aiType !== undefined && line.state !== undefined);
  const lines: BuiltLine[] = [];
  let droppedAny = false;
  for (const line of sealedAi) {
    const cited = citedRecordsOf(sealed, line);
    const checked = await checkSources({ records: reader.request }, cited.map((record) => ({ kind: "record", record })));
    if (checked.kind !== "passed") {
      droppedAny = true;
      // The record is one the user may not open now: the denied entry is written, which raises the alert (FR-010).
      const deps = aiLineDepsOf(services, call, reader);
      const outcome = checked.kind === "denied" ? "denied" : "withheld_unapproved_source";
      if (deps !== undefined && !(await deps.writeEntry({ requestId: deps.newId(), outcome, sources: [] }))) return { lines, heldSummary: true, droppedAny, logFailed: true };
      continue;
    }
    const sources: Source[] = checked.sources.map((source) => ({
      table: (source.shown.kind === "record" ? source.shown.table : "interaction") as SourceTable, id: source.logged.id,
      title: source.shown.title, sensitivity: source.logged.sensitivity, scope: source.logged.scope,
    }));
    lines.push(builtLineOf(
      { lineId: line.lineId, text: textOf(line) ?? AI_WORDS_ON_YOUR_SCREEN, type: line.aiType!, sources }, line.state!, line.digest,
    ));
  }
  return { lines, heldSummary: sealedAi.some((line) => line.aiType === "relationship-summary"), droppedAny, logFailed: false };
}
