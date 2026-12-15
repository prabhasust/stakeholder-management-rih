// F-025 T014 (TS-12 unit part; FR-010, FR-014, SC-002; contracts/relationship-settings.schema.json): the three settings
// the relationship views read: relationships.priorityWeights, relationships.attentionStatuses and the existing
// stale.days. Reading returns the stored values; a row that is missing or does not validate is null (fail closed, so
// the views answer settingsReady false). A change is checked before it is saved, and a refusal names the key at fault.
import { describe, expect, it } from "vitest";
import {
  checkedAttentionStatuses, checkedPriorityWeights, checkedStaleDays, readRelationshipSettings, RELATIONSHIP_SETTING_KEYS,
} from "../../services/bff/src/relationships/relationship-settings";

const rows = (entries: Record<string, string>) => Object.entries(entries).map(([key, value]) => ({ key, value }));
const ALL = {
  "relationships.priorityWeights": JSON.stringify({ power: 1, proximity: 2, interest: 3, urgency: 4 }),
  "relationships.attentionStatuses": JSON.stringify({ statuses: ["at-risk", "cooling"] }),
  "stale.days": "60",
};

describe("TS-12 reading the three settings", () => {
  it("fr_010 returns the stored weights, statuses and days", () => {
    expect(readRelationshipSettings(rows(ALL))).toEqual({
      priorityWeights: { power: 1, proximity: 2, interest: 3, urgency: 4 },
      attentionStatuses: ["at-risk", "cooling"],
      staleDays: 60,
    });
  });

  it("fr_010 the keys are the contract's three", () => {
    expect(RELATIONSHIP_SETTING_KEYS).toEqual({
      priorityWeights: "relationships.priorityWeights", attentionStatuses: "relationships.attentionStatuses", staleDays: "stale.days",
    });
  });

  it("fr_010 a missing row is null, and the other two still read (fail closed per setting)", () => {
    const { "relationships.priorityWeights": _weights, ...withoutWeights } = ALL;
    expect(readRelationshipSettings(rows(withoutWeights))).toEqual({ priorityWeights: null, attentionStatuses: ["at-risk", "cooling"], staleDays: 60 });
    expect(readRelationshipSettings([])).toEqual({ priorityWeights: null, attentionStatuses: null, staleDays: null });
  });

  it("fr_010 a stored value that does not validate is null, not repaired", () => {
    const read = readRelationshipSettings(rows({
      "relationships.priorityWeights": JSON.stringify({ power: 0, proximity: 0, interest: 0, urgency: 0 }),
      "relationships.attentionStatuses": "not json",
      "stale.days": "0",
    }));
    expect(read).toEqual({ priorityWeights: null, attentionStatuses: null, staleDays: null });
  });
});

describe("TS-12 priority weights: whole numbers 0 to 10, at least one above 0, exactly the four keys", () => {
  const ok = { power: 1, proximity: 1, interest: 1, urgency: 1 };

  it("fr_010 accepts the default and the extremes", () => {
    expect(checkedPriorityWeights(ok)).toEqual({ ok: true, value: ok });
    expect(checkedPriorityWeights({ power: 10, proximity: 0, interest: 0, urgency: 0 }).ok).toBe(true);
    expect(checkedPriorityWeights({ power: 0, proximity: 0, interest: 0, urgency: 1 }).ok).toBe(true);
  });

  it.each([
    ["all zero", { power: 0, proximity: 0, interest: 0, urgency: 0 }, "weights"],
    ["eleven", { ...ok, power: 11 }, "power"],
    ["minus one", { ...ok, interest: -1 }, "interest"],
    ["a fraction", { ...ok, urgency: 1.5 }, "urgency"],
    ["a text", { ...ok, proximity: "2" }, "proximity"],
    ["a missing key", { power: 1, proximity: 1, interest: 1 }, "urgency"],
    ["an extra key", { ...ok, score: 3 }, "score"],
    ["not an object", [1, 1, 1, 1], "weights"],
    ["null", null, "weights"],
  ])("fr_010 refuses %s and names %s", (_label, value, field) => {
    expect(checkedPriorityWeights(value)).toEqual({ ok: false, field });
  });
});

describe("TS-12 attention statuses: one to four statuses, no repeat, never empty", () => {
  it("fr_014 accepts one status and all four", () => {
    expect(checkedAttentionStatuses({ statuses: ["at-risk"] })).toEqual({ ok: true, value: ["at-risk"] });
    expect(checkedAttentionStatuses({ statuses: ["strong", "steady", "cooling", "at-risk"] }).ok).toBe(true);
  });

  it.each([
    ["empty", { statuses: [] }],
    ["a repeat", { statuses: ["at-risk", "at-risk"] }],
    ["an unknown status", { statuses: ["lost"] }],
    ["not-assessed", { statuses: ["not-assessed"] }],
    ["more than four", { statuses: ["strong", "steady", "cooling", "at-risk", "strong"] }],
    ["not an array", { statuses: "at-risk" }],
    ["no statuses key", {}],
    ["an extra key", { statuses: ["at-risk"], also: 1 }],
  ])("fr_014 refuses %s and names statuses", (_label, value) => {
    expect(checkedAttentionStatuses(value)).toEqual({ ok: false, field: "statuses" });
  });
});

describe("TS-12 stale days: a whole number 1 to 3,650", () => {
  it.each([1, 30, 60, 3650])("fr_014 accepts %i", (days) => {
    expect(checkedStaleDays({ days })).toEqual({ ok: true, value: days });
  });

  it.each([0, -1, 3651, 1.5, "60", null])("fr_014 refuses %s and names days", (days) => {
    expect(checkedStaleDays({ days })).toEqual({ ok: false, field: "days" });
  });

  it("fr_014 refuses a body with no days or an extra key", () => {
    expect(checkedStaleDays({})).toEqual({ ok: false, field: "days" });
    expect(checkedStaleDays({ days: 60, more: 1 })).toEqual({ ok: false, field: "days" });
  });
});
