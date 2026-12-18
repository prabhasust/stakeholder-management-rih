// F-026 T028 (TS-11; FR-011, FS-ACC-01, SC-006, threat model T-10): who sees the view.
// - The six roles that hold view on business records see "Accountability" under Engagement, and `/accountability` opens
//   the built page for them.
// - Each of the three refused roles (the hub administrator, the compliance reviewer and the UST support administrator)
//   does not see it, a direct visit gives the shell's refusal, and each of the three doors answers that user 403
//   `not_allowed`. The test runs all three refused users and fails when it ran fewer.
// The navigation and the route decision come from the profile's `shell.navigation` setting, as the web app reads it.
// The browser half is tests/e2e/accountability-access.spec.ts.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { allowedGroups, allowedItemKeys, NAVIGATION_CATALOGUE, type HubRoleId, type NavigationSettingRow } from "../../packages/navigation-catalogue";
import { decideRoute } from "../../apps/web/src/shared/shell/route-decision";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { ACCOUNTABILITY_DOORS, callDoor } from "../support/accountability-doors";

const VIEWING_ROLES: readonly HubRoleId[] = ["engager", "relationship_owner", "executive", "approver", "data_steward", "se_lead"];
const REFUSED_ROLES: readonly HubRoleId[] = ["hub_administrator", "compliance_reviewer", "support_admin"];

const navigation = (JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated-local.json", "utf8")) as {
  shell: { navigation: NavigationSettingRow[] };
}).shell.navigation;

interface SeededEntry { hubUserId: string; roles: HubRoleId[] }
const seeded = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededEntry[] }).seededHubUsers;

/** The seeded user who holds only this role. */
function userWithOnly(role: HubRoleId): SeededEntry {
  const found = seeded.find((user) => user.roles.length === 1 && user.roles[0] === role);
  if (!found) throw new Error(`No seeded user holds only ${role}.`);
  return found;
}

describe("TS-11 the navigation item (FR-011)", () => {
  it.each(VIEWING_ROLES)("fr_011 %s sees Accountability under Engagement and opens the built page", (role) => {
    const engagement = allowedGroups(allowedItemKeys([role], navigation)).find((group) => group.groupKey === "engagement");
    expect(engagement?.items.map((item) => item.title)).toContain("Accountability");
    expect(decideRoute("/accountability", [role], NAVIGATION_CATALOGUE, navigation).kind).toBe("item_page");
  });

  it("fs_acc_01 the three refused roles do not see it, and a direct visit is the shell's refusal", () => {
    let ran = 0;
    for (const role of REFUSED_ROLES) {
      expect(allowedItemKeys([role], navigation), role).not.toContain("accountability");
      expect(decideRoute("/accountability", [role], NAVIGATION_CATALOGUE, navigation).kind, role).toBe("refused");
      ran += 1;
    }
    expect(ran).toBe(3);
  });
});

describe("TS-11 the doors refuse the three roles (FR-011)", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("sc_006 each door answers each refused user 403 not_allowed", async () => {
    let ran = 0;
    for (const role of REFUSED_ROLES) {
      const token = await system.tokenFor(userWithOnly(role).hubUserId);
      for (const door of ACCOUNTABILITY_DOORS) {
        const reply = await callDoor(system, token, door);
        expect(reply.status, `${role} ${door}: ${reply.text}`).toBe(403);
        expect(reply.body.type, `${role} ${door}`).toBe("urn:srih:problem:not_allowed");
      }
      ran += 1;
    }
    expect(ran).toBe(3);
  }, 120_000);
});
