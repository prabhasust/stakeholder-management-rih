// T-TOV-01 (F-039 FR-013, DEC-F039-03): the test-only catalogue view is a code argument, only in simulated mode under
// NODE_ENV=test. No setting and no environment variable carries it, and the real code paths never pass it.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { acceptTestOnlyCatalogueEntry } from "../../connectors/shared/catalogue-entry";

const VIEW = { dataClasses: ["general"], residency: "Australia" };

describe("acceptTestOnlyCatalogueEntry (T-TOV-01)", () => {
  it("accepts the view in simulated mode under NODE_ENV=test", () => {
    expect(acceptTestOnlyCatalogueEntry(VIEW, "simulated", "test")).toEqual(VIEW);
  });

  it("passes on no view when none is given, in any mode", () => {
    for (const mode of ["simulated", "sandbox", "live"] as const) {
      expect(acceptTestOnlyCatalogueEntry(undefined, mode, "production")).toBeUndefined();
    }
  });

  it.each([
    ["sandbox", "test"], ["live", "test"], ["simulated", "production"], ["simulated", "development"], ["simulated", undefined],
  ] as const)("refuses the view in %s mode with NODE_ENV %s, with an explicit error", (mode, nodeEnvironment) => {
    expect(() => acceptTestOnlyCatalogueEntry(VIEW, mode, nodeEnvironment)).toThrow(/test-only catalogue view/);
  });
});

function sourceFiles(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (name === "node_modules") return [];
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("nothing real can pass the view (T-TOV-01)", () => {
  it("is named in no settings reader, environment factory, service, script or app", () => {
    const mentions = ["services", "scripts", "apps", "mocks"].flatMap(sourceFiles)
      .filter((path) => readFileSync(path, "utf8").includes("testOnlyCatalogueEntry"));
    expect(mentions).toEqual([]);
    const settingFiles = sourceFiles("connectors").filter((path) => /settings\.ts$/.test(path))
      .filter((path) => readFileSync(path, "utf8").includes("testOnlyCatalogueEntry"));
    expect(settingFiles).toEqual([]);
  });
});
