// F-030 (FR-019; DEVIATION T020, see implementation-notes): the service keeps no wording, only digests, so the reply to a confirm, a remove or a
// review cannot hold the words of an AI statement. It says so with one fixed sentence, and this file puts the words the page already has back,
// by line id. An export sends them to the service again, where each text is checked against the seal's digest (FR-020).
import type { BriefingPack } from "../api/briefing-client";

/** The sentence the service puts in place of an AI statement's words. It is the same text as `AI_WORDS_ON_YOUR_SCREEN` in the backend. */
export const AI_WORDS_ON_YOUR_SCREEN = "The words of this AI statement stay on your screen.";

/** The new pack with the words of each AI statement the service left out filled in from the pack on screen. */
export function keepAiWords(previous: BriefingPack, next: BriefingPack): BriefingPack {
  const known = new Map(previous.sections.flatMap((section) => section.lines).filter((line) => line.kind === "ai").map((line) => [line.lineId, line.text]));
  return {
    ...next,
    sections: next.sections.map((section) => ({
      ...section,
      lines: section.lines.map((line) => (line.kind === "ai" && line.text === AI_WORDS_ON_YOUR_SCREEN && known.has(line.lineId) ? { ...line, text: known.get(line.lineId)! } : line)),
    })),
  };
}
