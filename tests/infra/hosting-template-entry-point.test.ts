// TS-28 TS-29 FR-012 SC-005 NFR-SEC-D01 NFR-SEC-D08: one published entry point, TLS 1.2, nothing else public.
// Needs the pinned Bicep CLI (npm run test:infra); without it this suite is skipped and reported `not run`.
import { describe, expect, it } from "vitest";
import { bicepReady, compileTemplate, resourcesOfType } from "./compile-template";
import { deploymentNamed, objectsWithKey, passedValue, textOf } from "./template-helpers";

describe.skipIf(!bicepReady)("TS-28 FR-012 SC-005 the one entry point", () => {
  const environment = compileTemplate("infra/environment.bicep");

  it("declares exactly one public IP and one Application Gateway", () => {
    expect(resourcesOfType(environment, "Microsoft.Network/publicIPAddresses")).toHaveLength(1);
    expect(resourcesOfType(environment, "Microsoft.Network/applicationGateways")).toHaveLength(1);
  });

  it("deploys the entry point only when entryPointEnabled is true (the second pass)", () => {
    expect(JSON.stringify(deploymentNamed(environment, "entry-point")?.condition)).toContain("entryPointEnabled");
  });

  it("gives the web app and the backend-for-frontend internal ingress, and the background service none", () => {
    expect(passedValue(deploymentNamed(environment, "web-app"), "hasIngress")).toBe(true);
    expect(passedValue(deploymentNamed(environment, "bff"), "hasIngress")).toBe(true);
    expect(passedValue(deploymentNamed(environment, "background-service"), "hasIngress")).toBe(false);
    expect(textOf(environment)).toMatch(/'external',\s*false\(\)|"external":\s*false/);
    expect(textOf(environment)).not.toMatch(/'external',\s*true\(\)|"external":\s*true/);
  });

  it("makes the Container Apps environment internal, with no public network access", () => {
    expect(textOf(environment)).toMatch(/"internal":\s*true/);
    expect(textOf(environment)).toMatch(/"publicNetworkAccess":\s*"Disabled"/);
  });
});

describe.skipIf(!bicepReady)("TS-29 FR-012 the gateway's TLS and headers", () => {
  const gateways = resourcesOfType(compileTemplate("infra/environment.bicep"), "Microsoft.Network/applicationGateways");

  it("allows TLS 1.2 at the lowest", () => {
    expect(JSON.stringify(gateways)).toContain("TLSv1_2");
    expect(JSON.stringify(gateways)).not.toMatch(/TLSv1_[01]\b/);
  });

  it("speaks HTTPS to every back end", () => {
    const settings = objectsWithKey(gateways, "pickHostNameFromBackendAddress");
    expect(settings.length).toBeGreaterThan(0);
    for (const setting of settings) expect(setting.protocol).toBe("Https");
  });

  it("rewrites no header, so the web app's content security policy passes through untouched", () => {
    expect(JSON.stringify(gateways)).not.toMatch(/rewriteRuleSets|Content-Security-Policy/i);
  });

  it("disables no encryption at rest on any store", () => {
    expect(textOf(compileTemplate("infra/environment.bicep"))).not.toMatch(/"(?:supportsHttpsTrafficOnly|requireInfrastructureEncryption|encryption\w*)":\s*false/i);
  });
});
