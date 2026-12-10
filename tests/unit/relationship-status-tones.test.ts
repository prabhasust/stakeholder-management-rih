// F-025 T049 (TS-30 part, TS-22 part; FR-020, FR-024, FR-013, SC-010): the one mapping of relationship status to tone,
// word and icon (data-model.md section 2.1). Strong is good, Steady is steady, Cooling is cooling, At risk is risk. Not
// assessed and Hidden take the neutral card colour, never a status colour, so a missing value is never read as a status.
import { describe, expect, it } from "vitest";
import { RELATIONSHIP_STATUS_TONES } from "../../apps/web/src/shared/components/status-tones";

describe("TS-30 relationship status tones", () => {
  it("fr_013 maps the four assessed statuses to the four status tones", () => {
    expect(RELATIONSHIP_STATUS_TONES.strong.tone).toBe("good");
    expect(RELATIONSHIP_STATUS_TONES.steady.tone).toBe("steady");
    expect(RELATIONSHIP_STATUS_TONES.cooling.tone).toBe("cooling");
    expect(RELATIONSHIP_STATUS_TONES["at-risk"].tone).toBe("risk");
  });

  it("fr_020 gives each its word and its icon", () => {
    expect(Object.entries(RELATIONSHIP_STATUS_TONES).map(([key, one]) => [key, one.word, one.icon])).toEqual([
      ["strong", "Strong", "good"],
      ["steady", "Steady", "steady"],
      ["cooling", "Cooling", "cooling"],
      ["at-risk", "At risk", "risk"],
      ["not-assessed", "Not assessed", "question"],
      ["hidden", "Hidden", "lock"],
    ]);
  });

  it("fr_020 Not assessed and Hidden are neutral, not a status colour", () => {
    expect(RELATIONSHIP_STATUS_TONES["not-assessed"].tone).toBe("neutral");
    expect(RELATIONSHIP_STATUS_TONES.hidden.tone).toBe("neutral");
  });

  it("fr_024 every entry holds a word, so colour is never the only signal", () => {
    for (const one of Object.values(RELATIONSHIP_STATUS_TONES)) expect(one.word.length).toBeGreaterThan(0);
  });

  it("fr_024 holds no colour literal: only tone names, words and icon names", () => {
    expect(JSON.stringify(RELATIONSHIP_STATUS_TONES)).not.toMatch(/#[0-9a-f]{3,8}|rgb|hsl/i);
  });
});
