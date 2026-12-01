// TS-39 TS-40 FR-016 FR-017 NFR-SEC-L02 D-15 D-23: each resource logs to its own environment's log store; probes on /health.
// Needs the pinned Bicep CLI (npm run test:infra); without it this suite is skipped and reported `not run`.
import { describe, expect, it } from "vitest";
import { bicepReady, compileTemplate, resourcesOfType } from "./compile-template";
import { deploymentNamed, objectsWithKey, textOf } from "./template-helpers";

// Resource types the templates declare that support diagnostic settings. The workspace itself is left out: it is the destination.
const LOGGED_TYPES = [
  "Microsoft.KeyVault/vaults",
  "Microsoft.ContainerRegistry/registries",
  "Microsoft.App/managedEnvironments",
  "Microsoft.Network/virtualNetworks",
  "Microsoft.Network/networkSecurityGroups",
];

describe.skipIf(!bicepReady)("TS-39 FR-016 diagnostics go to the environment's own log store", () => {
  const templates = ["infra/environment.bicep", "infra/mock-hub.bicep"].map((entry) => compileTemplate(entry));

  it.each(LOGGED_TYPES)("every %s has a diagnostic setting", (type) => {
    for (const template of templates) {
      const settings = resourcesOfType(template, "Microsoft.Insights/diagnosticSettings");
      expect(settings.some((setting) => JSON.stringify(setting.scope).includes(type)), type).toBe(true);
    }
  });

  it("every diagnostic setting sends to the workspace passed in, never to a fixed or shared one", () => {
    for (const template of templates) {
      for (const setting of resourcesOfType(template, "Microsoft.Insights/diagnosticSettings")) {
        expect(JSON.stringify(setting.properties)).toContain("parameters('workspaceId')");
      }
    }
  });

  it("sets the workspace retention from the profile and turns local authentication off", () => {
    for (const entry of ["infra/environment.bicep", "infra/mock-hub.bicep"]) {
      const logStore = deploymentNamed(compileTemplate(entry), "log-store");
      expect(JSON.stringify(logStore?.properties?.parameters)).toContain("logStoreRetentionDays");
      expect(JSON.stringify(logStore)).toContain('"disableLocalAuth":true');
    }
  });

  it("passes the security-event destination to the components as a setting, and declares nothing for CON-13", () => {
    const text = textOf(compileTemplate("infra/environment.bicep"));
    expect(text).toContain("SECURITY_EVENT_DESTINATION");
    expect(text).not.toMatch(/CON-13/);
  });
});

describe.skipIf(!bicepReady)("TS-40 FR-017 health probes", () => {
  it.each([["infra/environment.bicep", "web-app"], ["infra/environment.bicep", "bff"], ["infra/environment.bicep", "background-service"], ["infra/mock-hub.bicep", "mock-hub"]])(
    "%s: %s has liveness and readiness probes on /health",
    (entry, deployment) => {
      const probes = objectsWithKey(deploymentNamed(compileTemplate(entry), deployment), "httpGet");
      expect(probes.map((probe) => probe.type).sort()).toEqual(["Liveness", "Readiness"]);
      for (const probe of probes) expect(probe.httpGet).toMatchObject({ path: "/health" });
    },
  );
});
