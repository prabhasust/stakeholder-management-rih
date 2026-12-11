// TS-03: when a record matches the lens (F-015 FR-001, FR-009, I-LENS-1). Synthetic ids only.
import { describe, expect, it } from "vitest";
import { recordMatchesLens, recordIdsMatchingLens, type LensLink } from "../../services/bff/src/role-lens/lens-match";

const MEETING_LEAD = "role-client-lead";
const REGULATOR = "role-stakeholder-regulator";
const ADVISOR = "role-stakeholder-advisor";
const link = (role: string | null, more: Partial<LensLink> = {}): LensLink => ({ role, userMayOpen: true, pendingSuggestion: false, ...more });

describe("recordMatchesLens", () => {
  it("matches when a link the user may open holds the role", () => {
    expect(recordMatchesLens([link(REGULATOR), link(ADVISOR)], { internalRole: null, externalRole: REGULATOR })).toBe(true);
    expect(recordMatchesLens([link(ADVISOR)], { internalRole: null, externalRole: REGULATOR })).toBe(false);
  });

  it("matches a pair across two links", () => {
    const links = [link(MEETING_LEAD), link(REGULATOR)];
    expect(recordMatchesLens(links, { internalRole: MEETING_LEAD, externalRole: REGULATOR })).toBe(true);
    expect(recordMatchesLens([link(MEETING_LEAD)], { internalRole: MEETING_LEAD, externalRole: REGULATOR })).toBe(false);
  });

  it("never matches on a link with no role, a pending suggestion or a hidden link", () => {
    const lens = { internalRole: null, externalRole: REGULATOR };
    expect(recordMatchesLens([link(null)], lens)).toBe(false);
    expect(recordMatchesLens([link(REGULATOR, { pendingSuggestion: true })], lens)).toBe(false);
    expect(recordMatchesLens([link(REGULATOR, { userMayOpen: false })], lens)).toBe(false);
  });

  it("with Any in both groups matches every record, even one with no link", () => {
    expect(recordMatchesLens([], { internalRole: null, externalRole: null })).toBe(true);
    expect(recordMatchesLens([link(null)], { internalRole: null, externalRole: null })).toBe(true);
  });
});

describe("recordIdsMatchingLens", () => {
  it("lists a record once when one person holds two roles on it, and keeps the list's order", () => {
    const records = [
      { id: "r1", links: [link(REGULATOR), link(REGULATOR), link(ADVISOR)] },
      { id: "r2", links: [link(ADVISOR)] },
      { id: "r3", links: [link(REGULATOR)] },
    ];
    expect(recordIdsMatchingLens(records, { internalRole: null, externalRole: REGULATOR })).toEqual(["r1", "r3"]);
  });
});
