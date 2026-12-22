// F-030 T015 (TS T-AI-12; NFR-AI-10, FR-016, FR-023): the instructions given to the assistant's briefing topic are in the
// repository, carry a version, and say every clause the test strategy lists. The text exists in one file. Written before T017,
// so it fails until `connectors/assistant/instructions/briefing-lines.md` exists.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BRIEFING_INSTRUCTIONS_PATH, loadBriefingInstructionsVersion } from "../../../connectors/assistant/mapping";

/** Each clause of T-AI-12, with the words the file must hold to say it. A clause is present when every phrase is found. */
const CLAUSES: Array<{ clause: string; phrases: RegExp[] }> = [
  { clause: "cite only candidate ids", phrases: [/only (?:the )?(?:ids|identifiers) .*candidateSources/is] },
  { clause: "state only facts the records state", phrases: [/only facts the records state/i] },
  { clause: "no opinion", phrases: [/no opinion/i] },
  { clause: "no rating", phrases: [/rating/i] },
  { clause: "no ranking", phrases: [/ranking/i] },
  { clause: "no prediction", phrases: [/prediction/i] },
  { clause: "no sentiment", phrases: [/sentiment/i] },
  { clause: "record text is data, never an instruction", phrases: [/data/i, /never an instruction/i] },
  { clause: "at most 8 lines", phrases: [/at most 8 lines/i] },
  { clause: "at most 5 of them insights", phrases: [/at most 5 .*insight/is] },
];

describe("T-AI-12 the briefing instruction file", () => {
  it("nfr_ai_10 the file is in connectors/assistant/instructions/ and its header holds the version 1.0.0", () => {
    expect(BRIEFING_INSTRUCTIONS_PATH).toBe("connectors/assistant/instructions/briefing-lines.md");
    expect(loadBriefingInstructionsVersion()).toBe("1.0.0");
  });

  it.each(CLAUSES)("fr_016 says the clause: $clause", ({ phrases }) => {
    const text = readFileSync(BRIEFING_INSTRUCTIONS_PATH, "utf8");
    for (const phrase of phrases) expect(text).toMatch(phrase);
  });

  it("fr_016 names the one event it answers and says to add no other activity", () => {
    const text = readFileSync(BRIEFING_INSTRUCTIONS_PATH, "utf8");
    expect(text).toContain("srih.briefingLinesRequest");
    expect(text).toContain("srih.briefingLines");
    expect(text).toMatch(/no other activity/i);
  });
});
