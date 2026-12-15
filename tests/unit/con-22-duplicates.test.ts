// The rule that tells a second copy from a redelivery (F-040 FR-003; port contract). Test: T-DUP-05, unit half.
import "../support/offline-setup";
import { describe, expect, it } from "vitest";
import { kindOfDelivery } from "../../connectors/azure-integration/duplicates";

const known = {
  alreadyReceived: new Set(["MSG-FINISHED"]),
  inHand: [{ messageId: "MSG-HELD", sequenceNumber: 5 }],
  thisCall: [{ messageId: "MSG-NOW", sequenceNumber: 9 }],
};

describe("t_dup_05 kindOfDelivery", () => {
  it.each([
    ["MSG-NEW", 1, "first"],
    ["MSG-FINISHED", 1, "second_copy"],
    ["MSG-HELD", 5, "redelivery"],
    ["MSG-HELD", 6, "second_copy"],
    ["MSG-NOW", 9, "redelivery"],
    ["MSG-NOW", 10, "second_copy"],
  ])("%s number %i is a %s", (messageId, sequenceNumber, kind) => {
    expect(kindOfDelivery({ messageId, sequenceNumber }, known)).toBe(kind);
  });
});
