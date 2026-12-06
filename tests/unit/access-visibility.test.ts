// T050 (T-VIS-03 unit part; AM-04, AM-06; FR-008, FR-009, FR-014, FS-ACC-03, FS-ACC-04, NFR-SEC-D03): who may see a
// record of a scope and level (data-model section 6), and the scope and level a link takes (F-005's link rule, D1).
// Every row of the section 6 table has an allowed case and a refused case.
import { describe, expect, it } from "vitest";
import { canSee, linkScopeOf, type UserAccess } from "../../packages/access-model";

function user(changes: Partial<UserAccess>): UserAccess {
  return {
    hubUserId: "00000000-0000-4000-8000-00000000d001", roles: ["engager"], scopes: [], clearance: {},
    holdsColumnProfile: true, hubWideClearance: "general", hiddenFields: [], ...changes,
  };
}

const networkSensitive = user({ scopes: ["network"], clearance: { network: "sensitive" }, hubWideClearance: "sensitive" });
const bothRestricted = user({
  roles: ["se_lead"], scopes: ["network", "retail-facing"], clearance: { network: "restricted", "retail-facing": "restricted" }, hubWideClearance: "restricted",
});
const bothSplit = user({
  roles: ["executive"], scopes: ["network", "retail-facing"], clearance: { network: "restricted", "retail-facing": "general" }, hubWideClearance: "restricted",
});
const administrator = user({ roles: ["hub_administrator"] });
const noRole = user({ roles: [] });

describe("AM-04 network and retail-facing: the scope and clearance for that scope", () => {
  it("fr_008 a network user cleared to sensitive sees network general and sensitive", () => {
    expect(canSee(networkSensitive, "network", "general")).toBe(true);
    expect(canSee(networkSensitive, "network", "sensitive")).toBe(true);
  });

  it("fr_008 the same user is refused network restricted (below clearance) and any retail-facing record (out of scope)", () => {
    expect(canSee(networkSensitive, "network", "restricted")).toBe(false);
    expect(canSee(networkSensitive, "retail-facing", "general")).toBe(false);
  });

  it("fr_009 clearance is per scope: cleared restricted in network but general in retail-facing", () => {
    expect(canSee(bothSplit, "network", "restricted")).toBe(true);
    expect(canSee(bothSplit, "retail-facing", "general")).toBe(true);
    expect(canSee(bothSplit, "retail-facing", "sensitive")).toBe(false);
  });
});

describe("AM-04 hub-wide: any role and the hub-wide clearance (DEC-F006-19)", () => {
  it("fr_008 a role holder with no team scope sees general hub-wide rows", () => {
    expect(canSee(administrator, "hub-wide", "general")).toBe(true);
  });

  it("fr_008 sensitive and restricted hub-wide rows need hubWideClearance", () => {
    expect(canSee(administrator, "hub-wide", "sensitive")).toBe(false);
    expect(canSee(administrator, "hub-wide", "restricted")).toBe(false);
    expect(canSee(networkSensitive, "hub-wide", "sensitive")).toBe(true);
    expect(canSee(networkSensitive, "hub-wide", "restricted")).toBe(false);
    expect(canSee(bothRestricted, "hub-wide", "restricted")).toBe(true);
  });

  it("fr_002 a user with no role sees no hub-wide row", () => {
    expect(canSee(noRole, "hub-wide", "general")).toBe(false);
  });
});

describe("AM-04 network-and-retail-facing: both scopes, cleared in both (D1)", () => {
  it("fr_014 a user holding both scopes and cleared in both sees it", () => {
    expect(canSee(bothRestricted, "network-and-retail-facing", "restricted")).toBe(true);
  });

  it("fr_014 one scope only, or the level in one scope only, is refused", () => {
    expect(canSee(networkSensitive, "network-and-retail-facing", "general")).toBe(false);
    expect(canSee(bothSplit, "network-and-retail-facing", "sensitive")).toBe(false);
    expect(canSee(bothSplit, "network-and-retail-facing", "general")).toBe(true);
  });
});

describe("fail closed: a record with no scope or no level is visible to nobody", () => {
  it.each([[undefined, "general"], ["network", undefined], [undefined, undefined]] as const)("nfr_sec_d03 scope %s, level %s", (scope, level) => {
    expect(canSee(bothRestricted, scope, level)).toBe(false);
  });
});

describe("AM-06 a link's scope and sensitivity (F-005's link rule)", () => {
  it("fr_014 same scope stays that scope", () => {
    expect(linkScopeOf({ scope: "network", sensitivity: "general" }, { scope: "network", sensitivity: "general" }).scope).toBe("network");
  });

  it("fr_014 network with retail-facing is the composite scope", () => {
    expect(linkScopeOf({ scope: "network", sensitivity: "general" }, { scope: "retail-facing", sensitivity: "general" }).scope).toBe("network-and-retail-facing");
    expect(linkScopeOf({ scope: "retail-facing", sensitivity: "general" }, { scope: "network", sensitivity: "general" }).scope).toBe("network-and-retail-facing");
  });

  it("fr_014 a team scope against hub-wide is the team scope", () => {
    expect(linkScopeOf({ scope: "hub-wide", sensitivity: "general" }, { scope: "retail-facing", sensitivity: "general" }).scope).toBe("retail-facing");
    expect(linkScopeOf({ scope: "network", sensitivity: "general" }, { scope: "hub-wide", sensitivity: "general" }).scope).toBe("network");
  });

  it("fr_014 the sensitivity is the more restrictive of the two", () => {
    expect(linkScopeOf({ scope: "network", sensitivity: "general" }, { scope: "network", sensitivity: "restricted" }).sensitivity).toBe("restricted");
    expect(linkScopeOf({ scope: "network", sensitivity: "sensitive" }, { scope: "network", sensitivity: "general" }).sensitivity).toBe("sensitive");
  });
});
