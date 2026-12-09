// T-MSG-01 (all 16 messages) and T-WORDS-01 (F-028 T027, T029; FR-006, NFR-UX-09, NFR-UX-10): every message has fixed
// text, and every sentence is short and free of jargon. Synthetic data only.
import { describe, expect, it } from "vitest";
import { MESSAGE_IDS, messageText } from "../../apps/web/src/features/ask/ask-messages";

// Words the product owner's plain-wording rule (FS §9.5) keeps out of what a person reads. PROPOSAL: the list is the
// technical words an assistant message is most likely to borrow; the product owner may add to it.
const JARGON = ["api", "http", "json", "token", "payload", "endpoint", "backend", "bff", "exception", "null", "timeout", "latency", "throttl", "oauth", "cors", "sdk", "llm", "prompt"];

function sentencesOf(text: string): string[] {
  return text.split(/(?<=[.?!])\s+/).map((sentence) => sentence.trim()).filter((sentence) => sentence !== "");
}

describe("T-MSG-01 every message has fixed text", () => {
  it("there are 16 messages and each has text of its own", () => {
    expect(MESSAGE_IDS).toHaveLength(16);
    const texts = MESSAGE_IDS.map((id) => messageText(id, 7));
    expect(texts.every((text) => text.length > 0)).toBe(true);
    expect(new Set(texts).size).toBe(16);
  });
});

describe("T-WORDS-01 plain wording", () => {
  it.each(MESSAGE_IDS)("%s: every sentence has at most 20 words and none is jargon", (id) => {
    const text = messageText(id, 7);
    for (const sentence of sentencesOf(text)) {
      expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(20);
    }
    for (const word of JARGON) expect(text.toLowerCase(), `${id} uses "${word}"`).not.toContain(word);
  });
});
