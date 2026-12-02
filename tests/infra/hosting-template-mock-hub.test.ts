// TS-27 TS-33 FR-011 FR-021 D-01 D-10 SIM-MCK-02 SIM-MCK-04: the mock hub has no public route and one mock key.
// Needs the pinned Bicep CLI (npm run test:infra); without it this suite is skipped and reported `not run`.
import { describe, expect, it } from "vitest";
import { bicepReady, compileTemplate, resourcesOfType } from "./compile-template";
import { ROLE, nestedTemplate, roleGrantsIn, textOf } from "./template-helpers";

describe.skipIf(!bicepReady)("TS-33 FR-021 D-01 the hub is reached only through private endpoints", () => {
  const hub = compileTemplate("infra/mock-hub.bicep");

  it("declares no public IP and no application gateway", () => {
    expect(resourcesOfType(hub, "Microsoft.Network/publicIPAddresses")).toHaveLength(0);
    expect(resourcesOfType(hub, "Microsoft.Network/applicationGateways")).toHaveLength(0);
  });

  it("makes the Container Apps environment internal, with public network access disabled", () => {
    const environments = resourcesOfType(hub, "Microsoft.App/managedEnvironments");
    expect(environments).toHaveLength(1);
    expect(JSON.stringify(environments[0])).toMatch(/"internal":\s*true/);
    expect(JSON.stringify(environments[0])).toMatch(/"publicNetworkAccess":\s*"Disabled"/);
  });

  it("approves a connection only for each entry of mockHubConnections, which the describe step fills for served environments", () => {
    const approvals = resourcesOfType(hub, "Microsoft.App/managedEnvironments/privateEndpointConnections");
    expect(approvals).toHaveLength(1);
    expect(JSON.stringify(approvals[0])).toContain("mockHubConnections");
    // The approval state is a variable of the module; the resource must use it, and it must say Approved.
    expect(JSON.stringify(approvals[0])).toContain("variables('approval')");
    expect(nestedTemplate(hub, "mock-key-grant")?.variables).toMatchObject({ approval: { status: "Approved" } });
  });
});

describe.skipIf(!bicepReady)("TS-27 FR-011 D-10 the one mock key", () => {
  const hub = compileTemplate("infra/mock-hub.bicep");

  it("holds one mock key secret in the hub vault, besides the conditional connection-string secret that the hub never creates", () => {
    const always = resourcesOfType(hub, "Microsoft.KeyVault/vaults/secrets").filter((secret) => secret.condition === undefined);
    expect(always).toHaveLength(1);
    expect(JSON.stringify(always[0])).toContain("mockKeyName");
  });

  it("gives each served component read on that one secret, not on the vault", () => {
    const grants = roleGrantsIn(hub, "mock-key-grant").filter((grant) => grant.roleId === ROLE.keyVaultSecretsUser && JSON.stringify(grant.resource).includes("componentPrincipals"));
    expect(grants.length).toBeGreaterThan(0);
    // Bicep writes a secret's scope as `Microsoft.KeyVault/vaults/{0}/secrets/{1}`; a vault-wide grant would end at `vaults/{0}`.
    for (const grant of grants) expect(JSON.stringify(grant.resource.scope)).toMatch(/Microsoft\.KeyVault\/vaults\/\{0\}\/secrets\/\{1\}/);
  });

  it("makes no second copy of the key: the value is created once", () => {
    expect((textOf(hub).match(/newGuid/g) ?? []).length).toBeLessThanOrEqual(1);
  });
});
