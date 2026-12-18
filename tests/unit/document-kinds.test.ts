// F-024 T023 (FR-002, FR-007; data-model §8): the record-kind words of the addresses and views map to the store's table
// names and back, and a word that is not one of the seven is refused rather than guessed.
import { describe, expect, it } from "vitest";
import { RECORD_KIND_WORDS, kindWordOfTable, tableOfKindWord } from "../../services/bff/src/documents/document-kinds";

describe("fr_002 record-kind words", () => {
  it("map each of the seven words to its table", () => {
    expect(RECORD_KIND_WORDS).toEqual(["person", "organisation", "interaction", "commitment", "risk", "issue", "position"]);
    expect(RECORD_KIND_WORDS.map(tableOfKindWord)).toEqual([
      "contact", "account", "srih_interaction", "srih_commitment", "srih_risk", "srih_issue", "srih_position",
    ]);
  });

  it("map each table back to its word", () => {
    for (const word of RECORD_KIND_WORDS) expect(kindWordOfTable(tableOfKindWord(word)!)).toBe(word);
  });

  it("refuse an unknown word and an unknown table", () => {
    expect(tableOfKindWord("document")).toBeUndefined();
    expect(tableOfKindWord("contact")).toBeUndefined();
    expect(kindWordOfTable("srih_document")).toBeUndefined();
  });
});
