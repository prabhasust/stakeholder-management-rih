// T005 (FR-011; TS T-RULE-01): the 6 notification kinds and their 6 kind words come back in contract order.
import { describe, expect, it } from "vitest";
import { NOTIFICATION_KINDS } from "../../packages/notification-rules/kinds";
import { KIND_WORDS, kindWordsOf } from "../../packages/notification-rules/words";

describe("T-RULE-01 kinds and kind words", () => {
  it("lists the 6 kinds in the order of data-model section 1", () => {
    expect([...NOTIFICATION_KINDS]).toEqual([
      "commitment-reminder", "position-submitted", "position-approved", "position-returned", "risk-escalated", "owner-changed",
    ]);
  });

  it("gives each kind its words, in the same order", () => {
    expect(NOTIFICATION_KINDS.map(kindWordsOf)).toEqual([
      "Commitment reminder", "Position waiting for approval", "Position approved", "Position returned",
      "Risk escalation", "Relationship owner changed",
    ]);
  });

  it("holds words for exactly the 6 kinds and no more", () => {
    expect(Object.keys(KIND_WORDS)).toEqual([...NOTIFICATION_KINDS]);
  });
});
