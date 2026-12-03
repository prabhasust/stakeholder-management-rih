// F-010 FR-004, FR-005: the roles a user holds, from the hub groups the user holds and the profile mapping.
import { describe, expect, it } from "vitest";
import { rolesHeldBy } from "../../services/bff/src/auth/hub-roles";

const MAPPING = [
  { groupId: "group-engager", roles: ["engager" as const] },
  { groupId: "group-owner", roles: ["relationship_owner" as const] },
  { groupId: "group-support", roles: ["support_admin" as const] },
  { groupId: "group-board-reader", roles: [] },
  { groupId: "group-two-roles", roles: ["approver" as const, "engager" as const] },
];

describe("rolesHeldBy", () => {
  it("gives one group its roles", () => {
    expect(rolesHeldBy(["group-owner"], MAPPING)).toEqual(["relationship_owner"]);
  });

  it("gives two groups the union, in role order with engager first and support_admin last", () => {
    expect(rolesHeldBy(["group-support", "group-owner", "group-engager"], MAPPING)).toEqual([
      "engager",
      "relationship_owner",
      "support_admin",
    ]);
  });

  it("lists a role granted by two groups once", () => {
    expect(rolesHeldBy(["group-engager", "group-two-roles"], MAPPING)).toEqual(["engager", "approver"]);
  });

  it("gives the board-reader group no role", () => {
    expect(rolesHeldBy(["group-board-reader"], MAPPING)).toEqual([]);
  });

  it("ignores a group that is not in the mapping", () => {
    expect(rolesHeldBy(["group-not-listed", "group-owner"], MAPPING)).toEqual(["relationship_owner"]);
  });

  it("gives the same answer whatever the order of the groups", () => {
    const groups = ["group-support", "group-engager", "group-owner"];
    expect(rolesHeldBy([...groups].reverse(), MAPPING)).toEqual(rolesHeldBy(groups, MAPPING));
  });
});
