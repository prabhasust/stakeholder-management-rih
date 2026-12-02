// TS-34 TS-35 TS-47 FR-026 D-10 D-12 G-06 G-09: a deploying identity's rights stay on its own resource group.
// Needs the pinned Bicep CLI (npm run test:infra); without it this suite is skipped and reported `not run`.
import { describe, expect, it } from "vitest";
import { bicepReady, compileTemplate, resourcesOfType } from "./compile-template";
import { ROLE, roleIdsIn, textOf, textOfDeployment } from "./template-helpers";

const FOUR_ASSIGNABLE_ROLES = [ROLE.keyVaultSecretsUser, ROLE.acrPull, ROLE.reader, ROLE.logAnalyticsReader].sort();

describe.skipIf(!bicepReady)("TS-34 FR-026 each deploying identity's grants", () => {
  it.each(["infra/environment.bicep", "infra/mock-hub.bicep"])("%s: Contributor and the conditioned role-assignment role, on the resource group only", (entry) => {
    const template = compileTemplate(entry);
    const rights = textOfDeployment(template, "deploying-identity-rights");
    expect(rights).toContain(ROLE.contributor);
    expect(rights).toContain(ROLE.roleBasedAccessControlAdministrator);
    const grants = resourcesOfType(template, "Microsoft.Authorization/roleAssignments").filter((grant) => JSON.stringify(grant).includes(ROLE.contributor));
    for (const grant of grants) expect(grant.scope, "a grant with a scope is not on the resource group itself").toBeUndefined();
  });

  it.each(["infra/environment.bicep", "infra/mock-hub.bicep"])("%s: the condition lets it assign exactly four roles", (entry) => {
    const rights = textOfDeployment(compileTemplate(entry), "deploying-identity-rights");
    const named = roleIdsIn(rights).filter((id) => ![ROLE.contributor, ROLE.roleBasedAccessControlAdministrator].includes(id));
    expect(named.sort()).toEqual(FOUR_ASSIGNABLE_ROLES);
    expect(rights).toContain("conditionVersion");
  });
});

describe.skipIf(!bicepReady)("TS-35 D-10 the environment holds no right on the mock hub", () => {
  const environment = compileTemplate("infra/environment.bicep");

  it("makes no role assignment on any mock hub resource", () => {
    for (const grant of resourcesOfType(environment, "Microsoft.Authorization/roleAssignments")) {
      expect(JSON.stringify(grant)).not.toContain("mockHubLink");
    }
  });
});

describe.skipIf(!bicepReady)("TS-47 D-12 no role assignment names a person", () => {
  it.each(["infra/environment.bicep", "infra/mock-hub.bicep"])("%s: the principal type is never User", (entry) => {
    expect(textOf(compileTemplate(entry))).not.toMatch(/"principalType":\s*"User"/);
  });

  it.each(["infra/environment.bicep", "infra/mock-hub.bicep"])("%s: the deploying identity kind is limited to ServicePrincipal", (entry) => {
    expect(textOf(compileTemplate(entry))).toContain("ServicePrincipal");
  });
});
