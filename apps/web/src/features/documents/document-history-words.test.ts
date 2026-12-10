// F-024 T093 (UI-02 History; FR-021, NFR-002): the words of a history entry. A stored code or id is never shown: a document
// type, topic or person is named, or reads "Not shown" when the screen cannot name it; an empty value reads "None".
import { describe, expect, it } from "vitest";
import { changedFieldOf, historyHeadline, historyValueWords, type HistoryEntry, type HistoryNames } from "./document-history-words";

const BY = { id: "0e5a1000-0000-5000-8000-000000000001", displayName: "Synth Lead" };
const entryOf = (overrides: Partial<HistoryEntry>): HistoryEntry => ({
  action: "changed", field: "title", from: null, to: null, linked: null, by: BY, on: "2026-11-27T02:00:00Z", ...overrides,
});

const NAMES: HistoryNames = {
  typeName: (code) => ({ "formal-letter": "Formal letter" } as Record<string, string>)[code],
  topicName: (id) => ({ "5eed0000-0000-4000-8000-00000000000a": "Network tariffs" } as Record<string, string>)[id],
  personName: (id) => (id === BY.id ? BY.displayName : undefined),
};

describe("history headline", () => {
  it("fr_021 a change names its field; a hand-over names the responsible person", () => {
    expect(historyHeadline(entryOf({ field: "documentDate" }))).toBe("Document date changed");
    expect(historyHeadline(entryOf({ action: "responsible-changed", field: "responsiblePerson" }))).toBe("Responsible person changed");
  });

  it("fr_021 a link names the record, or says Not shown", () => {
    const linked = { table: "risk" as const, recordId: "5eed0000-0000-4000-8000-000000000001", title: "Synthetic risk" };
    expect(historyHeadline(entryOf({ action: "linked", field: null, linked }))).toBe("Linked to Synthetic risk");
    expect(historyHeadline(entryOf({ action: "unlinked", field: null }))).toBe("Link ended to Not shown");
  });

  it("fr_019 soft delete and archive", () => {
    expect(historyHeadline(entryOf({ action: "soft-deleted", field: null }))).toBe("Soft deleted");
    expect(historyHeadline(entryOf({ action: "archived", field: null }))).toBe("Archived");
  });
});

describe("history values", () => {
  it("fr_021 only changes show earlier and new values", () => {
    expect(changedFieldOf(entryOf({ field: "title" }))).toBe("title");
    expect(changedFieldOf(entryOf({ action: "uploaded", field: null }))).toBeUndefined();
  });

  it("nfr_002 a code or an id is named, never shown", () => {
    expect(historyValueWords("documentType", "formal-letter", NAMES)).toBe("Formal letter");
    expect(historyValueWords("documentType", "unknown-code", NAMES)).toBe("Not shown");
    expect(historyValueWords("responsiblePerson", BY.id.toUpperCase(), NAMES)).toBe("Synth Lead");
    expect(historyValueWords("responsiblePerson", "0e5a1000-0000-5000-8000-000000000099", NAMES)).toBe("Not shown");
    expect(historyValueWords("topics", "5eed0000-0000-4000-8000-00000000000a,5eed0000-0000-4000-8000-00000000000b", NAMES))
      .toBe("Network tariffs, Not shown");
  });

  it("fr_021 text and dates read as a person writes them; an empty value reads None", () => {
    expect(historyValueWords("title", "A briefing", NAMES)).toBe("A briefing");
    expect(historyValueWords("documentDate", "2026-11-27T02:00:00Z", NAMES)).toBe("27 Nov 2026");
    expect(historyValueWords("title", null, NAMES)).toBe("None");
    expect(historyValueWords("topics", "", NAMES)).toBe("None");
  });
});
