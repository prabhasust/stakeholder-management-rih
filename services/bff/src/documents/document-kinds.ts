// F-024 T024 (FR-002; data-model §8): the seven record-kind words that addresses and views use, and the store tables
// behind them. A person is `contact` and an organisation `account` in the store; the words are the hub's own.

export const RECORD_KIND_WORDS = ["person", "organisation", "interaction", "commitment", "risk", "issue", "position"] as const;
export type RecordKindWord = typeof RECORD_KIND_WORDS[number];

const TABLE_OF_WORD: Readonly<Record<RecordKindWord, string>> = {
  person: "contact", organisation: "account", interaction: "srih_interaction", commitment: "srih_commitment",
  risk: "srih_risk", issue: "srih_issue", position: "srih_position",
};

/** The store table of a word, or undefined for anything that is not one of the seven (never guessed). */
export function tableOfKindWord(word: string): string | undefined {
  return (RECORD_KIND_WORDS as readonly string[]).includes(word) ? TABLE_OF_WORD[word as RecordKindWord] : undefined;
}

/** The word of a store table, or undefined when the table is not a record kind a document hangs from. */
export function kindWordOfTable(table: string): RecordKindWord | undefined {
  return RECORD_KIND_WORDS.find((word) => TABLE_OF_WORD[word] === table);
}
