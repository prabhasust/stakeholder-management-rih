// F-022 T016 (T-DRF-06 and T-DRF-01 unit parts; CR-F022-01 D; FR-007, FR-019, FR-033, FR-035, BRU-03): after `canSee`, the
// `draft_audience` step hides an open version (Draft or In review) and a never-approved position from a user outside its audience
// (the owner and the authors, plus the named approver while In review), with the missing-record reply and the receipt `scope`. A
// Discarded version is for nobody. An audience that is not known fails closed. The step is for every action but `create`
// (the store sets the audience of a new row). The reason is internal: it is never logged and never returned (NFR-002).
import { describe, expect, it } from "vitest";
import { decideAction, decideReturn, receiptFor, type Action, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";

const ME = "00000000-0000-4000-8000-00000000d001";
const OTHER = "00000000-0000-4000-8000-00000000d002";

function holding(...roles: RoleId[]): UserAccess {
  return { hubUserId: ME, roles, scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [] };
}

function version(status: string, audience: readonly string[] | undefined, changes: Partial<RecordFacts> = {}): RecordFacts {
  return {
    table: "srih_positionversion", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: OTHER, status, hasParent: true,
    isLink: false, authors: [OTHER], namedApprover: ME, positionStatus: "approved", audience, ...changes,
  };
}

function position(status: string, audience: readonly string[] | undefined): RecordFacts {
  return { table: "srih_position", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: OTHER, status, hasParent: false, isLink: false, audience };
}

const ACTIONS: Action[] = ["view", "edit", "approve", "export", "delete"];

describe("T-DRF-06 the draft audience step (CR-F022-01 D)", () => {
  it.each(ACTIONS)("fr_019 %s: a Draft is missing to a user outside its audience, whatever their role", (action) => {
    const decision = decideAction(holding("se_lead", "data_steward", "approver"), action, version("draft", [OTHER]));
    expect(decision).toMatchObject({ allowed: false, reason: "draft_audience", receipt: "scope" });
  });

  it("fr_019 an In review version is seen by the audience, which holds the named approver", () => {
    expect(decideAction(holding("approver"), "view", version("in-review", [OTHER, ME])).allowed).toBe(true);
    expect(decideAction(holding("approver"), "view", version("in-review", [OTHER]))).toMatchObject({ allowed: false, reason: "draft_audience" });
  });

  it("fr_019 an approved version is seen by everyone who sees the position, with or without an audience", () => {
    expect(decideAction(holding("executive"), "view", version("approved", undefined)).allowed).toBe(true);
    expect(decideAction(holding("executive"), "view", version("approved", [])).allowed).toBe(true);
  });

  it("fr_035 a Discarded version is for nobody, the owner included", () => {
    expect(decideAction(holding("engager"), "view", version("discarded", [ME]))).toMatchObject({ allowed: false, reason: "draft_audience" });
  });

  it("fr_019 a never-approved position is missing to a user outside its audience, and seen by one inside it", () => {
    expect(decideAction(holding("se_lead"), "view", position("never-approved", [OTHER]))).toMatchObject({ allowed: false, reason: "draft_audience", receipt: "scope" });
    expect(decideAction(holding("engager"), "view", position("never-approved", [OTHER, ME])).allowed).toBe(true);
  });

  it("fr_019 an approved or retired position has no audience and is seen by everyone who may open it", () => {
    expect(decideAction(holding("executive"), "view", position("approved", undefined)).allowed).toBe(true);
    expect(decideAction(holding("executive"), "view", position("retired", undefined)).allowed).toBe(true);
  });

  it("fr_019 a missing audience read fails closed on an open version and on a never-approved position", () => {
    expect(decideAction(holding("se_lead"), "view", version("draft", undefined)).allowed).toBe(false);
    expect(decideAction(holding("se_lead"), "view", version("in-review", undefined)).allowed).toBe(false);
    expect(decideAction(holding("se_lead"), "view", position("never-approved", undefined)).allowed).toBe(false);
  });

  it("fr_010 a create is not judged by the audience: the store sets the audience of a new row", () => {
    expect(decideAction(holding("se_lead"), "create", version("draft", undefined)).allowed).toBe(true);
    expect(decideAction(holding("se_lead"), "create", position("never-approved", undefined)).allowed).toBe(true);
  });

  it("fr_016 a return is judged by the audience too: a named approver outside it cannot return", () => {
    expect(decideReturn(holding("approver"), version("in-review", [OTHER, ME])).allowed).toBe(true);
    expect(decideReturn(holding("approver"), version("in-review", [OTHER]))).toMatchObject({ allowed: false, reason: "draft_audience" });
  });

  it("nfr_002 the reason has the same receipt as a record that is out of scope, so a person cannot tell the two apart", () => {
    expect(receiptFor("draft_audience")).toBe(receiptFor("out_of_scope"));
    expect(receiptFor("draft_audience")).toBe("scope");
  });

  it("fr_019 a user with no role is refused for the role first, before the audience is looked at", () => {
    expect(decideAction(holding(), "view", version("draft", [OTHER]))).toMatchObject({ allowed: false, reason: "no_role" });
  });
});
