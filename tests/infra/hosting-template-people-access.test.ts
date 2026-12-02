// TS-32 FR-018 FR-016 D-09 D-16 G-04 G-05 G-10 NFR-SEC-A05 NFR-SEC-A13 FS-ACC-10 SIM-ENV-03: people get read access only, through groups.
// Needs the pinned Bicep CLI (npm run test:infra); without it this suite is skipped and reported `not run`.
import { describe, expect, it } from "vitest";
import { bicepReady, compileTemplate } from "./compile-template";
import { ROLE, roleGrantsIn, roleIdsIn, textOf, textOfDeployment } from "./template-helpers";

describe.skipIf(!bicepReady)("TS-32 FR-018 the grants to people", () => {
  const environment = compileTemplate("infra/environment.bicep");
  const people = textOfDeployment(environment, "people-access");

  it("gives Reader on the resource group and Log Analytics Reader on the log store, and no other role", () => {
    expect(roleIdsIn(people).sort()).toEqual([ROLE.reader, ROLE.logAnalyticsReader].sort());
  });

  it("gives Log Analytics Reader on the log store itself, not on the resource group (G-10)", () => {
    const grants = roleGrantsIn(environment, "people-access").filter((grant) => grant.roleId === ROLE.logAnalyticsReader);
    expect(grants.length).toBeGreaterThan(0);
    for (const grant of grants) expect(JSON.stringify(grant.resource.scope)).toContain("Microsoft.OperationalInsights/workspaces");
  });

  it("gives Reader to groups only, never to a user", () => {
    expect(people).toMatch(/'Group'|"Group"/);
    expect(textOf(environment)).not.toMatch(/"principalType":\s*"User"/);
  });

  it("makes no assignment to an elevation group: the template never reads that list", () => {
    expect(textOf(environment)).not.toContain("elevation");
  });

  it("gives no group a write role: Contributor, Owner and the role-assignment role appear only for the deploying identity", () => {
    expect(people).not.toContain(ROLE.contributor);
    expect(people).not.toContain(ROLE.roleBasedAccessControlAdministrator);
  });
});
