// F-033 T079 (TS-18; FR-024, DEC-F033-01, ADR-F033-06): the proposal seam. The shipped seam is unbound and answers `ai_unavailable`; the
// test-only source gives the answer key's extraction for the scripted transcript, so the doors can be tried before F-020 exists.
import { afterEach, describe, expect, it } from "vitest";
import { bindProposalSource, boundProposalSource, unboundProposalSource } from "../../services/bff/src/knowledge/proposal-source";
import { downProposalSource, KEY_EXTRACTION, keyProposalsFor, testProposalSource, TRANSCRIPT_PEOPLE } from "../support/proposal-source";
import { TRANSCRIPT_TEXT } from "../support/knowledge-calls";

afterEach(() => { bindProposalSource(undefined); });

describe("the seam as shipped", () => {
  it("fr_026 is unbound, and an unbound seam answers ai_unavailable and builds nothing", async () => {
    expect(boundProposalSource()).toBe(unboundProposalSource);
    expect(await boundProposalSource().proposalsFor({ sessionId: "s", transcript: TRANSCRIPT_TEXT })).toEqual({ ok: false, reason: "ai_unavailable" });
  });

  it("fr_024 a source can be bound for a test and unbound again", () => {
    const source = testProposalSource();
    bindProposalSource(source);
    expect(boundProposalSource()).toBe(source);
    bindProposalSource(undefined);
    expect(boundProposalSource()).toBe(unboundProposalSource);
  });
});

describe("the test-only source", () => {
  const items = keyProposalsFor(TRANSCRIPT_TEXT);
  const count = (kind: string) => items.filter((item) => item.proposalKind === kind).length;

  it("fr_024 gives one proposal for each person, issue and state of play the key lists, and one interaction", () => {
    expect(count("person")).toBe(KEY_EXTRACTION.people.length);
    expect(count("issue")).toBe(KEY_EXTRACTION.issues.length);
    expect(count("state-of-play")).toBe(KEY_EXTRACTION.stateOfPlay.length);
    expect(count("interaction")).toBe(1);
  });

  it("fr_024 each proposal carries a source passage that is a line of the transcript, within the 1,000 characters the table keeps", () => {
    for (const item of items) {
      expect(item.sourcePassage.length, item.proposalKind).toBeGreaterThan(0);
      expect(item.sourcePassage.length).toBeLessThanOrEqual(1000);
      expect(TRANSCRIPT_TEXT).toContain(item.sourcePassage);
    }
  });

  it("fr_024 the people are the ones the transcript names, and a transcript that names none gives none", async () => {
    expect(items.filter((item) => item.proposalKind === "person").map((item) => `${item.proposedValues.givenName} ${item.proposedValues.familyName}`)).toEqual([...TRANSCRIPT_PEOPLE]);
    const answer = await testProposalSource().proposalsFor({ sessionId: "s", transcript: "Nothing said." });
    expect(answer.ok && answer.items.filter((item) => item.proposalKind === "person")).toEqual([]);
  });

  it("fr_026 a source can answer as an AI that is down or capped would", async () => {
    expect(await downProposalSource("cap_reached").proposalsFor({ sessionId: "s", transcript: "" })).toEqual({ ok: false, reason: "cap_reached" });
  });
});
