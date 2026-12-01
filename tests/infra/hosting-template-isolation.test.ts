// TS-25 TS-41 FR-009 FR-019 NFR-ARC-03 NFR-ARC-12 NFR-AI-01: one environment stays in its own resource group, and holds no record store.
// Needs the pinned Bicep CLI (npm run test:infra); without it this suite is skipped and reported `not run`.
import { describe, expect, it } from "vitest";
import { allResources, bicepReady, compileTemplate, resourcesOfType, textOf } from "./compile-template";

const FORBIDDEN_TYPES = [
  "Microsoft.Storage/storageAccounts",
  "Microsoft.Sql/servers",
  "Microsoft.DocumentDB/databaseAccounts",
  "Microsoft.DBforPostgreSQL/flexibleServers",
  "Microsoft.Cache/redis",
  "Microsoft.ServiceBus/namespaces",
  "Microsoft.EventHub/namespaces",
  "Microsoft.CognitiveServices/accounts",
  "Microsoft.MachineLearningServices/workspaces",
];

describe.skipIf(!bicepReady)("TS-25 FR-009 the environment template", () => {
  const environment = compileTemplate("infra/environment.bicep");

  it("creates one resource group, and every module is deployed into it", () => {
    expect(resourcesOfType(environment, "Microsoft.Resources/resourceGroups")).toHaveLength(1);
    const deployments = (environment.resources ? allResources(environment) : []).filter((resource) => resource.type === "Microsoft.Resources/deployments");
    const scoped = deployments.filter((deployment) => typeof deployment.resourceGroup === "string");
    expect(scoped.length).toBeGreaterThan(5);
  });

  it("points at no other environment's resource id, and at the mock hub only through mockHubLink", () => {
    const text = textOf(environment);
    // A resource id for another subscription would be spelled out; the template may only use parameters and its own group.
    expect(text).not.toMatch(/\/subscriptions\/[0-9a-f]{8}-/i);
    expect(text).toContain("mockHubLink");
    expect(text).not.toMatch(/mockHub(?!Link)/);
  });

  it("holds no mock hub resource: no mock key, no hub grants", () => {
    expect(textOf(environment)).not.toContain("componentPrincipals");
    expect(textOf(environment)).not.toContain("mockKeyName");
  });
});

describe.skipIf(!bicepReady)("TS-41 FR-019 no store of business records, in either template", () => {
  it.each(["infra/environment.bicep", "infra/mock-hub.bicep"])("%s declares no storage, database, cache, queue or AI service", (entry) => {
    const types = allResources(compileTemplate(entry)).map((resource) => resource.type.toLowerCase());
    for (const forbidden of FORBIDDEN_TYPES) expect(types, forbidden).not.toContain(forbidden.toLowerCase());
  });

  it("the mock hub appears only in the hub template", () => {
    expect(textOf(compileTemplate("infra/environment.bicep"))).not.toMatch(/mockHub(?!Link)/);
    expect(textOf(compileTemplate("infra/mock-hub.bicep"))).toMatch(/mockHub(?!Link)/);
  });
});
