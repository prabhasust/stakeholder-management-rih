// T044 (F-010 FR-004, threat T-04): the only part of the signed-in user the shell may hold and show.
import { describe, expect, it } from "vitest";
import { toShellUserView } from "../../../apps/web/src/shared/shell/shell-user-view";
import type { SignedInUser } from "../../../apps/web/src/shared/signed-in-user";

const user: SignedInUser = {
  objectId: "object-id-1",
  tenantId: "tenant-id-1",
  displayName: "Synthetic Person",
  userPrincipalName: "synthetic.person@example.invalid",
  groupIds: ["group-id-1"],
  hubGroupIds: ["hub-group-id-1"],
  simulated: true,
  roles: ["engager", "se_lead"],
  environmentMode: "simulated",
};

describe("toShellUserView", () => {
  it("holds the display name and the roles, and nothing else", () => {
    expect(toShellUserView(user)).toEqual({ displayName: "Synthetic Person", roles: ["engager", "se_lead"] });
  });

  it("gives none of the other fields of a user, even when the user has extra ones", () => {
    // The made-up token starts with "test-only-" so the repository secret scan knows it is not a credential.
    const extra = { ...user, accessToken: "test-only-token-1", somethingNew: "x" } as SignedInUser;
    const keys = Object.keys(toShellUserView(extra));
    expect(keys.sort()).toEqual(["displayName", "roles"]);
    expect(JSON.stringify(toShellUserView(extra))).not.toMatch(/object-id-1|tenant-id-1|example\.invalid|group-id-1|token-1/);
  });

  it("copies the roles, so a later change to the user does not change the view", () => {
    const view = toShellUserView(user);
    expect(view.roles).not.toBe(user.roles);
  });
});
