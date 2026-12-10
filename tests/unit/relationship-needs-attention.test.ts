// F-025 T077 (TS-18 part; FR-014, FS-INT-06, SC-004): who needs attention. A stakeholder is listed for a reason: its
// latest assessment's status is one of the attention statuses (column-profile holders only), or it was last contacted
// more than the stale days ago. Days are whole Canberra calendar days, so a daylight-saving change never moves a
// stakeholder across the line. Owned stakeholders come first, then name, then id; never by status.
import { describe, expect, it } from "vitest";
import { lastContactOf } from "../../services/bff/src/register/linked-records";
import { canberraDaysBetween, needsAttentionOf, type AttentionCandidate } from "../../services/bff/src/relationships/needs-attention";

const SETTINGS = { statuses: ["at-risk" as const], staleDays: 60 };
/** T: 2026-12-01, a day in Canberra daylight-saving time (UTC+11). */
const NOW = new Date("2026-12-01T02:00:00.000Z");

const candidate = (id: string, over: Partial<AttentionCandidate> = {}): AttentionCandidate => ({
  id, name: `Person ${id}`, kind: "person", sensitivity: "general", lastContact: null, status: "steady", owned: false, ...over,
});
/** A contact `days` Canberra days before T, at midday there. */
const daysBefore = (days: number) => new Date(Date.UTC(2026, 11, 1 - days, 1, 0, 0)).toISOString();

describe("TS-18 days in Canberra time", () => {
  it("fr_014 counts whole calendar days, the same one day or the next in UTC", () => {
    expect(canberraDaysBetween("2026-11-30T14:00:00.000Z", new Date("2026-12-01T10:00:00.000Z"))).toBe(0);
    expect(canberraDaysBetween("2026-11-30T12:59:00.000Z", new Date("2026-12-01T10:00:00.000Z"))).toBe(1);
  });

  it("fr_014 counts across the daylight-saving change in April and October", () => {
    // Canberra leaves daylight saving on 5 Apr 2026 and enters it on 4 Oct 2026; each calendar day still counts as one.
    expect(canberraDaysBetween("2026-04-01T01:00:00.000Z", new Date("2026-04-10T01:00:00.000Z"))).toBe(9);
    expect(canberraDaysBetween("2026-09-30T01:00:00.000Z", new Date("2026-10-09T01:00:00.000Z"))).toBe(9);
  });
});

describe("TS-18 the no-contact reason", () => {
  it("fr_014 60 days is not flagged and 61 is", () => {
    expect(needsAttentionOf([candidate("a", { lastContact: daysBefore(60) })], SETTINGS, NOW)).toEqual([]);
    const [flagged] = needsAttentionOf([candidate("b", { lastContact: daysBefore(61) })], SETTINGS, NOW);
    expect(flagged.reasons).toEqual([{ kind: "no-contact", days: 61 }]);
  });

  it("fr_014 a stakeholder never contacted is not flagged for the no-contact reason", () => {
    expect(needsAttentionOf([candidate("a", { lastContact: null })], SETTINGS, NOW)).toEqual([]);
  });

  it("fr_014 a draft interaction does not count: the contact is the latest confirmed one", () => {
    const links = [
      { id: "l1", person: "p", artefact: "i-old", role: null, linkDate: daysBefore(74) },
      { id: "l2", person: "p", artefact: "i-draft", role: null, linkDate: daysBefore(2) },
    ];
    const interactions = [{ id: "i-old", status: "confirmed" }, { id: "i-draft", status: "draft" }];
    const lastContact = lastContactOf(links, interactions);
    const [flagged] = needsAttentionOf([candidate("a", { lastContact })], SETTINGS, NOW);
    expect(flagged.reasons).toEqual([{ kind: "no-contact", days: 74 }]);
  });

  it("fr_014 follows the stale days setting", () => {
    const thirtyOne = candidate("a", { lastContact: daysBefore(31) });
    expect(needsAttentionOf([thirtyOne], SETTINGS, NOW)).toEqual([]);
    expect(needsAttentionOf([thirtyOne], { ...SETTINGS, staleDays: 30 }, NOW)).toHaveLength(1);
  });
});

describe("TS-18 the status reason", () => {
  it("fr_014 a holder is listed when the status is one of the attention statuses", () => {
    const [flagged] = needsAttentionOf([candidate("a", { status: "at-risk" })], SETTINGS, NOW);
    expect(flagged.reasons).toEqual([{ kind: "status", relationshipStatus: "at-risk" }]);
  });

  it("fr_014 follows the attention statuses setting", () => {
    const cooling = candidate("a", { status: "cooling" });
    expect(needsAttentionOf([cooling], SETTINGS, NOW)).toEqual([]);
    expect(needsAttentionOf([cooling], { ...SETTINGS, statuses: ["at-risk", "cooling"] }, NOW)).toHaveLength(1);
  });

  it("fr_014 a stakeholder with both reasons gets both, status first", () => {
    const [flagged] = needsAttentionOf([candidate("a", { status: "at-risk", lastContact: daysBefore(74) })], SETTINGS, NOW);
    expect(flagged.reasons.map((reason) => reason.kind)).toEqual(["status", "no-contact"]);
  });

  it("fr_015 a non-holder (status null) gets the no-contact reason only", () => {
    expect(needsAttentionOf([candidate("a", { status: null })], SETTINGS, NOW)).toEqual([]);
    const [flagged] = needsAttentionOf([candidate("b", { status: null, lastContact: daysBefore(70) })], SETTINGS, NOW);
    expect(flagged.reasons.map((reason) => reason.kind)).toEqual(["no-contact"]);
  });

  it("fr_014 not-assessed is never an attention status", () => {
    expect(needsAttentionOf([candidate("a", { status: "not-assessed" })], SETTINGS, NOW)).toEqual([]);
  });
});

describe("TS-16 the order", () => {
  const flaggedAll = (over: Record<string, Partial<AttentionCandidate>>) =>
    Object.entries(over).map(([id, one]) => candidate(id, { status: "at-risk", ...one }));

  it("fr_015 owned first, then name, then id; never by status or days", () => {
    const list = needsAttentionOf(flaggedAll({
      z: { name: "Zoe", owned: true }, a: { name: "Abe", owned: false, status: "at-risk" }, m: { name: "Mia", owned: true },
      q: { name: "Abe", owned: false, lastContact: daysBefore(400) },
    }), SETTINGS, NOW);
    expect(list.map((item) => item.id)).toEqual(["m", "z", "a", "q"]);
    expect(list.map((item) => item.owned)).toEqual([true, true, false, false]);
  });
});
