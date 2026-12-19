// F-031 T014 (TS-15 unit part; FR-007, FR-008): the stale rule. The viewer's confirmed contacts go in; the reasons come
// out. Dates are offsets from T (2026-12-01), as the pack's are.
import { describe, expect, it } from "vitest";
import { addDaysTo } from "../../packages/commitment-rules";
import { staleReasons } from "../../packages/data-quality-rules";

const T = "2026-12-01";
const DAYS = 60;
const confirmed = (daysBefore: number) => ({ occurredOn: addDaysTo(T, -daysBefore), status: "confirmed" as const });

const reasons = (facts: { contacts: Array<{ occurredOn: string; status: "draft" | "confirmed" }>; personStatus?: "active" | "moved" | "left" }) =>
  staleReasons({ today: T, staleDays: DAYS, personStatus: "active", ...facts });

describe("staleReasons (FR-007, FR-008)", () => {
  it("does not flag a contact 60 days before today", () => {
    expect(reasons({ contacts: [confirmed(60)] })).toEqual([]);
  });

  it("flags a contact 61 days before today", () => {
    expect(reasons({ contacts: [confirmed(61)] })).toEqual(["no-contact"]);
  });

  it("uses the latest of several contacts", () => {
    expect(reasons({ contacts: [confirmed(200), confirmed(5)] })).toEqual([]);
  });

  it("flags no contact at all", () => {
    expect(reasons({ contacts: [] })).toEqual(["no-contact"]);
  });

  it("ignores a draft: a person with only a recent draft is stale", () => {
    expect(reasons({ contacts: [{ occurredOn: addDaysTo(T, -1), status: "draft" }] })).toEqual(["no-contact"]);
  });

  it("gives moved and left whatever the contact", () => {
    expect(reasons({ contacts: [confirmed(1)], personStatus: "moved" })).toEqual(["moved"]);
    expect(reasons({ contacts: [confirmed(1)], personStatus: "left" })).toEqual(["left"]);
  });

  it("gives two reasons in one result, in the order no-contact then moved or left", () => {
    expect(reasons({ contacts: [confirmed(90)], personStatus: "left" })).toEqual(["no-contact", "left"]);
  });

  it("follows a changed threshold at once", () => {
    expect(staleReasons({ today: T, staleDays: 30, personStatus: "active", contacts: [confirmed(45)] })).toEqual(["no-contact"]);
    expect(staleReasons({ today: T, staleDays: 90, personStatus: "active", contacts: [confirmed(45)] })).toEqual([]);
  });
});
