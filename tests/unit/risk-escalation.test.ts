// F-023 T059 (FR-013, FR-014): an escalation event's id, and who is told.
import { describe, expect, it } from "vitest";
import { escalationEventId } from "../../services/bff/src/risks/escalation-ids";
import { recipientsOf } from "../../services/bff/src/risks/escalation-recipients";

const RISK = "5eed0009-0000-4000-8000-000000007001";

describe("T059 the event id (FR-013)", () => {
  it("fr_013 the same risk and version give the same id, so one escalation makes one event", () => {
    expect(escalationEventId(RISK, "7")).toBe(escalationEventId(RISK, "7"));
    expect(escalationEventId(RISK, "7")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("fr_013 another version or another risk gives another id", () => {
    expect(escalationEventId(RISK, "8")).not.toBe(escalationEventId(RISK, "7"));
    expect(escalationEventId("5eed0009-0000-4000-8000-000000007002", "7")).not.toBe(escalationEventId(RISK, "7"));
  });
});

describe("T059 who is told (FR-014)", () => {
  it("fr_014 only contacts who may open the risk are named; the others are counted", () => {
    const mayOpen = (hubUserId: string) => hubUserId === "a" || hubUserId === "c";
    expect(recipientsOf(["a", "b", "c", "left-the-hub"], mayOpen)).toEqual({ recipients: ["a", "c"], notNotifiedCount: 2, noContactsSet: false });
  });

  it("fr_014 an empty list says that no contact is set", () => {
    expect(recipientsOf([], () => true)).toEqual({ recipients: [], notNotifiedCount: 0, noContactsSet: true });
  });
});
