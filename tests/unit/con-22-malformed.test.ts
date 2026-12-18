// The identifier and reason rules for held-aside messages (F-040 FR-004; data-model §4.1 and §4.2). Test: T-MAL-01,
// unit half.
import "../support/offline-setup";
import { describe, expect, it } from "vitest";
import { heldAsideReason, heldMessageId, reportedId } from "../../connectors/azure-integration/held-aside";

describe("t_mal_01 identifiers", () => {
  it("numbers a forwarded copy from its source and sequence number", () => {
    expect([heldMessageId("queue", 7), heldMessageId("subscription", 7)]).toEqual(["HELD-Q-7", "HELD-S-7"]);
  });

  it.each([["order-17", "order-17"], [undefined, "HELD-Q-7"], ["bad\u0001id", "HELD-Q-7"], ["x".repeat(129), "HELD-Q-7"]])(
    "reports the original id %s only when it is printable", (original, reported) => {
      expect(reportedId(original, "queue", 7)).toBe(reported);
    });
});

describe("t_held_02 reasons", () => {
  it.each([
    [{ heldReason: "malformed" }, true, "malformed"],
    [{ heldReason: "malformed", deadLetterReason: "MaxDeliveryCountExceeded" }, true, "malformed"],
    [{ deadLetterReason: "MaxDeliveryCountExceeded" }, false, "too_many_deliveries"],
    // A property a sender set on an ordinary message is not the connector's word.
    [{ heldReason: "malformed" }, false, undefined],
    [{ deadLetterReason: "TTLExpiredException" }, false, undefined],
    [{}, true, undefined],
  ])("%o in the held-aside queue %s is %s", (item, inHeldAsideQueue, reason) => {
    expect(heldAsideReason(item, inHeldAsideQueue)).toBe(reason);
  });
});
