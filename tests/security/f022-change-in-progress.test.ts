// F-022 T016 (T-DRF-06 unit part; CR-F022-01 E; FR-033): a caller outside an open version's audience who may otherwise change a
// position is refused `change_in_progress`, after the role right. A caller with no update right is told 403 (`action_not_allowed`)
// and never the block, so nobody who may change nothing learns that a hidden change is in progress. The scope-change decision
// follows the same order. The fact `openVersionHidden` is true only when an open version exists that the caller cannot see; the
// backend gets it from the store's `openVersionState` action.
import { describe, expect, it } from "vitest";
import { decideAction, decideScopeChange, receiptFor, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";

const ME = "00000000-0000-4000-8000-00000000d001";
const OTHER = "00000000-0000-4000-8000-00000000d002";

const holding = (...roles: RoleId[]): UserAccess => ({
  hubUserId: ME, roles, scopes: ["network", "retail-facing"], clearance: { network: "restricted", "retail-facing": "restricted" },
  holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
});

const approvedPosition = (changes: Partial<RecordFacts> = {}): RecordFacts => ({
  table: "srih_position", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: OTHER, status: "approved",
  hasParent: false, isLink: false, ...changes,
});

describe("T-DRF-06 change in progress (CR-F022-01 E)", () => {
  it("fr_033 a caller with the update right is blocked while a hidden version is open", () => {
    const decision = decideAction(holding("se_lead"), "edit", approvedPosition({ openVersionHidden: true }));
    expect(decision).toMatchObject({ allowed: false, reason: "change_in_progress" });
  });

  it("fr_033 the same change is allowed when no hidden version is open", () => {
    expect(decideAction(holding("se_lead"), "edit", approvedPosition({ openVersionHidden: false })).allowed).toBe(true);
    expect(decideAction(holding("se_lead"), "edit", approvedPosition()).allowed).toBe(true);
  });

  it.each(["executive", "approver", "relationship_owner"] as RoleId[])("fr_033 %s has no update right: 403 and never the block", (role) => {
    expect(decideAction(holding(role), "edit", approvedPosition({ openVersionHidden: true }))).toMatchObject({ allowed: false, reason: "action_not_allowed" });
  });

  it("fr_033 an Engager who does not own the position has no update right, so is told 403 and not the block", () => {
    expect(decideAction(holding("engager"), "edit", approvedPosition({ openVersionHidden: true }))).toMatchObject({ allowed: false, reason: "action_not_allowed" });
  });

  it("fr_033 a read is never blocked by an open version", () => {
    expect(decideAction(holding("se_lead"), "view", approvedPosition({ openVersionHidden: true })).allowed).toBe(true);
  });

  it("fr_033 the block is about positions: another table with the same fact is decided as before", () => {
    const issue: RecordFacts = { ...approvedPosition({ openVersionHidden: true }), table: "srih_issue" };
    expect(decideAction(holding("se_lead"), "edit", issue).allowed).toBe(true);
  });

  it("fr_033 the receipt is the action's: the role passed, so the refusal is a business rule", () => {
    expect(receiptFor("change_in_progress")).toBe("action");
  });
});

describe("T-DRF-06 the scope-change decision follows the same order", () => {
  const target = { scope: "retail-facing" as const, sensitivity: "general" as const };

  it("fr_033 an S&E Lead is blocked while a hidden version is open", () => {
    expect(decideScopeChange(holding("se_lead"), approvedPosition({ openVersionHidden: true }), target)).toMatchObject({ allowed: false, reason: "change_in_progress" });
  });

  it("fr_033 an S&E Lead moves a position with no hidden version open", () => {
    expect(decideScopeChange(holding("se_lead"), approvedPosition(), target).allowed).toBe(true);
  });

  it("fr_033 a user who is not an S&E Lead is told the scope change is refused, never the block", () => {
    expect(decideScopeChange(holding("data_steward"), approvedPosition({ openVersionHidden: true }), target)).toMatchObject({ allowed: false, reason: "scope_change_refused" });
  });
});
