// TS-36 FR-014 SC-005 D-13: every resource that can carry a tag carries the five tags. Tested in both directions.
// The first suite needs no Bicep CLI: it proves the checker names an untagged resource. The second needs the pinned CLI.
import { describe, expect, it } from "vitest";
import { ArmResource, ArmTemplate, allResources, bicepReady, compileTemplate } from "./compile-template";

// Plan "Tag check". The last three are resource types a template declares as separate resources that Azure gives no tag
// property (an A record, a DNS zone group, a module deployment); they are recorded in implementation-notes.md for the standard's owner (FUP-01).
export const EXEMPT_TYPES = [
  "Microsoft.Authorization/roleAssignments",
  "Microsoft.Insights/diagnosticSettings",
  "Microsoft.Consumption/budgets",
  "Microsoft.App/managedEnvironments/privateEndpointConnections",
  "Microsoft.KeyVault/vaults/privateEndpointConnections",
  "Microsoft.KeyVault/vaults/secrets",
  "Microsoft.Network/privateDnsZones/A",
  "Microsoft.Network/privateEndpoints/privateDnsZoneGroups",
  "Microsoft.Resources/deployments",
].map((type) => type.toLowerCase());

/** Names each resource that is not of an exempt type and does not take its tags from the `tags` parameter. */
export function findUntagged(resources: ArmResource[]): string[] {
  return resources
    .filter((resource) => !EXEMPT_TYPES.includes(resource.type.toLowerCase()))
    .filter((resource) => !JSON.stringify(resource.tags ?? "").includes("parameters('tags')"))
    .map((resource) => `${resource.type} ${String(resource.name)}`);
}

describe("TS-36 FR-014 the tag check names what is untagged (no Bicep CLI needed)", () => {
  const tagged: ArmResource = { type: "Microsoft.Network/virtualNetworks", name: "tagged", tags: "[parameters('tags')]" };

  it("names a deliberately untagged resource of an unlisted type", () => {
    const untagged: ArmResource = { type: "Microsoft.Network/virtualNetworks", name: "untagged-network" };
    expect(findUntagged([tagged, untagged])).toEqual(["Microsoft.Network/virtualNetworks untagged-network"]);
  });

  it("does not name an untagged resource of an exempt type", () => {
    const grant: ArmResource = { type: "Microsoft.Authorization/roleAssignments", name: "grant" };
    expect(findUntagged([tagged, grant])).toEqual([]);
  });

  it("names a resource of a type that is on no list when it is untagged", () => {
    expect(findUntagged([{ type: "Microsoft.Example/unlisted", name: "stray" }])).toEqual(["Microsoft.Example/unlisted stray"]);
  });
});

describe.skipIf(!bicepReady)("TS-36 FR-014 SC-005 the compiled templates", () => {
  it.each(["infra/environment.bicep", "infra/mock-hub.bicep"])("%s: every resource that can carry a tag takes the five from the tags parameter", (entry) => {
    const template: ArmTemplate = compileTemplate(entry);
    expect(findUntagged(allResources(template).filter((resource) => resource.type !== "Microsoft.Resources/resourceGroups"))).toEqual([]);
  });

  it("the resource groups are tagged too, from the tags parameter of the entry template", () => {
    const groups = allResources(compileTemplate("infra/environment.bicep")).filter((resource) => resource.type === "Microsoft.Resources/resourceGroups");
    expect(groups).toHaveLength(1);
    expect(JSON.stringify(groups[0].tags)).toContain("parameters('tags')");
  });
});
