// TS-37 TS-38 FR-015 SC-005 D-19 NFR-LIC-04: one budget per environment and hub; scale to zero outside working hours, never in Production.
// Needs the pinned Bicep CLI (npm run test:infra); without it this suite is skipped and reported `not run`.
import { describe, expect, it } from "vitest";
import { bicepReady, compileTemplate, resourcesOfType } from "./compile-template";
import { deploymentNamed, textOfDeployment } from "./template-helpers";

describe.skipIf(!bicepReady)("TS-37 FR-015 the budget", () => {
  it.each(["infra/environment.bicep", "infra/mock-hub.bicep"])("%s: one monthly cost budget, with a 70% forecast and a 90% actual notification", (entry) => {
    const budgets = resourcesOfType(compileTemplate(entry), "Microsoft.Consumption/budgets");
    expect(budgets).toHaveLength(1);
    const text = JSON.stringify(budgets[0]);
    expect(text).toContain('"category":"Cost"');
    expect(text).toContain('"timeGrain":"Monthly"');
    expect(text).toMatch(/"threshold":70[^}]*"thresholdType":"Forecasted"|"thresholdType":"Forecasted"[^}]*"threshold":70/);
    expect(text).toMatch(/"threshold":90[^}]*"thresholdType":"Actual"|"thresholdType":"Actual"[^}]*"threshold":90/);
    expect((text.match(/"threshold":/g) ?? []).length).toBe(2);
  });

  it("takes the amount and the recipients from the profile, as the environment's own values", () => {
    const budget = deploymentNamed(compileTemplate("infra/environment.bicep"), "budget");
    expect(JSON.stringify(budget?.properties)).toContain("budget.monthlyAmount");
    expect(JSON.stringify(budget?.properties)).toContain("budget.alertRecipients");
  });
});

describe.skipIf(!bicepReady)("TS-38 FR-015 scale to zero outside working hours", () => {
  it("the component module scales to zero with a cron rule only when it is given working hours", () => {
    const component = textOfDeployment(compileTemplate("infra/environment.bicep"), "web-app");
    expect(component).toContain('"minReplicas"');
    expect(component).toContain("cron");
    expect(component).toMatch(/if\(variables\('scalesToZero'\),\s*0,\s*1\)/);
  });

  it("each component and the hub pass the profile's working hours; none passes a fixed window", () => {
    const environment = compileTemplate("infra/environment.bicep");
    for (const name of ["web-app", "bff", "background-service"]) {
      expect(JSON.stringify(deploymentNamed(environment, name)?.properties?.parameters), name).toContain("workingHours");
    }
    expect(JSON.stringify(deploymentNamed(compileTemplate("infra/mock-hub.bicep"), "mock-hub")?.properties?.parameters)).toContain("workingHours");
  });
});
