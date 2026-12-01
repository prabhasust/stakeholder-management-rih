// FR-002, NFR-INT-06, SIM-DIR-01 (threat T-16): only apps/web/src/shared/direct/ imports the MSAL packages, and no component calls the API.
// The existing .dependency-cruiser.cjs has a rule for the second point only; the first is checked here from the
// tool's own output, and the gap is recorded in implementation-notes.md for a person to close in the config.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

interface CruiseModule { source: string; dependencies: Array<{ resolved: string }> }
interface CruiseResult { modules: CruiseModule[]; summary: { violations: Array<{ rule: { name: string }; from: string; to: string }>; totalCruised: number } }

function cruiseWeb(): CruiseResult {
  const run = spawnSync(
    "./node_modules/.bin/depcruise",
    ["apps/web/src", "--config", ".dependency-cruiser.cjs", "--output-type", "json", "--ts-config", "apps/web/tsconfig.json"],
    { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 },
  );
  return JSON.parse(run.stdout) as CruiseResult;
}

describe("web app boundaries", () => {
  const result = cruiseWeb();

  it("checked real files (zero checked modules would pass by accident)", () => {
    expect(result.summary.totalCruised).toBeGreaterThan(5);
  });

  it("reports no violation of the existing rules", () => {
    expect(result.summary.violations).toEqual([]);
  });

  it("lets only files under shared/direct import @azure/msal-*", () => {
    const importers = result.modules
      .filter((module) => module.dependencies.some((dependency) => dependency.resolved.includes("@azure/msal-")))
      .map((module) => module.source);
    expect(importers.length).toBeGreaterThan(0);
    for (const importer of importers) expect(importer).toMatch(/^apps\/web\/src\/shared\/direct\//);
  });

  it("lets no component import an api module", () => {
    const offenders = result.modules
      .filter((module) => module.source.includes("/components/"))
      .filter((module) => module.dependencies.some((dependency) => /\/api\//.test(dependency.resolved)));
    expect(offenders.map((module) => module.source)).toEqual([]);
  });
});
