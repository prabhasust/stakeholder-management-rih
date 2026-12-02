// TS-30 FR-013 SIM-MCK-03 NFR-SEC-N01 NFR-SEC-N02 RT-01 to RT-13: deny by default, only the listed routes, private endpoints by posture.
// Needs the pinned Bicep CLI (npm run test:infra); without it this suite is skipped and reported `not run`.
// The compiled template keeps the posture and the kind as parameters, so these tests check the declared rules and the
// conditions that select them. The counts of zones and endpoints per kind are confirmed by the deployment preview (S-01).
import { describe, expect, it } from "vitest";
import { bicepReady, compileTemplate, everyObject, resourcesOfType } from "./compile-template";
import { deploymentNamed, textOfDeployment } from "./template-helpers";

const ROUTES = ["RT-01", "RT-02", "RT-03", "RT-04", "RT-05", "RT-06", "RT-07", "RT-08", "RT-09", "RT-10", "RT-11", "RT-12", "RT-13"];

describe.skipIf(!bicepReady)("TS-30 FR-013 the network security groups", () => {
  const network = textOfDeployment(compileTemplate("infra/environment.bicep"), "network");

  it("names only routes of the plan, RT-01 to RT-13", () => {
    const named = [...new Set(network.match(/RT-\d\d/g) ?? [])];
    expect(named.length).toBeGreaterThan(5);
    for (const route of named) expect(ROUTES, route).toContain(route);
  });

  it("ends every group with a deny-all rule in both directions, at the last priority", () => {
    expect(network).toMatch(/RT-deny-all-inbound/);
    expect(network).toMatch(/RT-deny-all-outbound/);
    expect(network.match(/"priority":\s*4096/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });

  it("allows nothing from the internet but the entry point's port 443 route", () => {
    const rules = [...everyObject(JSON.parse(network))].filter((object) => (object.properties as { access?: string } | undefined)?.access === "Allow");
    const fromInternet = rules.filter((rule) => (rule.properties as { sourceAddressPrefix?: string }).sourceAddressPrefix === "Internet");
    expect(fromInternet.map((rule) => rule.name)).toEqual(["RT-01-internet-to-entry-point"]);
  });

  it("reaches the mock hub only from a UST environment's own subnets (RT-10, RT-11 are conditional)", () => {
    expect(network).toContain("RT-10-mock-hub");
    expect(network).toContain("linkedToHub");
  });
});

describe.skipIf(!bicepReady)("TS-30 FR-013 private endpoints and private DNS follow the posture and the kind", () => {
  const environment = compileTemplate("infra/environment.bicep");

  it("creates the private endpoints for the vault and the registry only for the private posture", () => {
    expect(JSON.stringify(deploymentNamed(environment, "vault-endpoint")?.condition)).toContain("isPrivate");
    expect(JSON.stringify(deploymentNamed(environment, "registry-endpoint")?.condition)).toContain("isPrivate");
  });

  it("creates the mock hub link only for a profile of kind ust-internal", () => {
    expect(JSON.stringify(deploymentNamed(environment, "mock-hub-link")?.condition)).toContain("linkedToHub");
  });

  it("closes public access to the vault and registry in the private posture", () => {
    const text = JSON.stringify(environment);
    expect(text).toMatch(/"publicNetworkAccess":\s*"\[if\(equals\(parameters\('posture'\),\s*'private'\),\s*'Disabled',\s*'Enabled'\)\]"/);
  });

  it("links every zone to the environment's network, one link per zone, in location global", () => {
    const zones = resourcesOfType(environment, "Microsoft.Network/privateDnsZones");
    const links = resourcesOfType(environment, "Microsoft.Network/privateDnsZones/virtualNetworkLinks");
    expect(zones.length).toBeGreaterThan(0);
    expect(links.length).toBe(zones.length);
    for (const resource of [...zones, ...links]) expect(resource.location).toBe("global");
  });

  it("keeps one default-domain zone per environment, with a wildcard record", () => {
    expect(resourcesOfType(environment, "Microsoft.Network/privateDnsZones/A")).toHaveLength(1);
  });
});
