// CR-F009-04 (convergence feedback 1, item 2; F-009 FR-026, FR-028; F-006 D5 kept for every other case): the support
// administrator's business `view` grant applies only while F-009's support step answers "elevated" for the request.
// It opens records within the elevation's scopes and levels, and never export, create, edit, approve or delete.
// `accessOf` (the token's groups) can never set the elevation mark: only the support step does.
import { describe, expect, it } from "vitest";
import { accessOf, checkSettings, decideAction, ROLE_RIGHTS, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";
import { validSettingRows } from "../support/access-settings-fixtures";

const ADMINISTRATOR = "00000000-0000-4000-8000-00000000e001";
const COLLEAGUE = "00000000-0000-4000-8000-00000000e002";

/** A support administrator whose access the support step has set to network, up to restricted. */
function supportAdministrator(elevated: boolean, roles: RoleId[] = ["support_admin"]): UserAccess {
  return {
    hubUserId: ADMINISTRATOR, roles, scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: false,
    hubWideClearance: "restricted", hiddenFields: [], ...(elevated ? { elevatedForSupport: true } : {}),
  };
}

function interaction(changes: Partial<RecordFacts> = {}): RecordFacts {
  return {
    table: "srih_interaction", kindClass: "business", scope: "network", sensitivity: "restricted",
    responsiblePerson: COLLEAGUE, hasParent: false, isLink: false, ...changes,
  };
}

describe("CR-F009-04 the support administrator's view grant while elevated (FR-026)", () => {
  it("CR-F009-04 FR-026 elevated: a business record in the elevation's scope and level is viewable", () => {
    expect(decideAction(supportAdministrator(true), "view", interaction())).toEqual({ allowed: true, receipt: "action" });
  });

  it("CR-F009-04 FR-026 elevated: a record outside the elevation's scopes is refused on scope", () => {
    expect(decideAction(supportAdministrator(true), "view", interaction({ scope: "retail-facing" })))
      .toMatchObject({ allowed: false, reason: "out_of_scope", receipt: "scope" });
  });

  it("CR-F009-04 FR-026 elevated: export, create, edit, approve and delete stay refused", () => {
    for (const action of ["export", "create", "edit", "approve", "delete"] as const) {
      expect(decideAction(supportAdministrator(true), action, interaction()), action)
        .toMatchObject({ allowed: false, reason: "action_not_allowed", receipt: "action" });
    }
  });

  it("CR-F009-04 FR-028 not elevated (never approved, expired or not asked): business view is refused", () => {
    expect(decideAction(supportAdministrator(false), "view", interaction()))
      .toMatchObject({ allowed: false, reason: "action_not_allowed", receipt: "action" });
  });

  it("CR-F009-04 D5 the elevation mark gives no business right to any other role", () => {
    for (const role of ["hub_administrator", "compliance_reviewer"] as const) {
      expect(decideAction(supportAdministrator(true, [role]), "view", interaction()), role)
        .toMatchObject({ allowed: false, reason: "action_not_allowed" });
    }
  });

  it("CR-F009-04 the only conditional business grant is the support administrator's view", () => {
    const elevatedOnly = Object.entries(ROLE_RIGHTS).flatMap(([role, rights]) =>
      Object.entries(rights).flatMap(([action, grants]) =>
        grants.filter((grant) => grant.condition === "while-elevated").map((grant) => `${role}.${action}.${grant.kindClass}`)));
    expect(elevatedOnly).toEqual(["support_admin.view.business"]);
  });

  it("CR-F009-04 accessOf never marks a user elevated, whatever groups the token carries", () => {
    const read = checkSettings(validSettingRows());
    if (read.kind !== "complete") throw new Error("the fixture settings must be complete");
    const everyGroup = [
      ...read.settings["identity.hubGroupRoles"], ...read.settings["identity.hubGroupScopes"], ...read.settings["identity.hubGroupClearances"],
    ].map((entry) => entry.groupId);
    expect(accessOf(everyGroup, read, ADMINISTRATOR).elevatedForSupport).toBeUndefined();
  });
});
