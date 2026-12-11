// T068 (FR-022, NFR-001, SIM-CON-10, NFR-INT-10, SIM-MCK-13, SIM-PRN-13; T-SEC-01, US4-15): the feeds mock and the portal mock
// are test code. Neither is named in the client deployment description, and no product folder imports `mocks/`. The check
// passes when written (nothing yet names a mock there); the planted lines are the proof that it can fail.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** The ways a deployment file could name one of the two mocks: folder, part name, mock name or port. */
const MOCK_NAMES = /sys-013-public-feeds|sys-023-consultation-portal|public-feeds-mock|consultation-portal-mock|mock-SYS-013|mock-SYS-023|\b3448\b|\b3450\b/i;
/** An import of anything under `mocks/`, from any depth. */
const IMPORT_OF_MOCKS = /from\s+["'](?:\.{1,2}\/)*(?:[^"']*\/)?mocks\//;
const PRODUCT_FOLDERS = ["apps", "services", "connectors", "packages"];

function filesUnder(directory: string, matches: RegExp): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (name === "node_modules") return [];
    return statSync(path).isDirectory() ? filesUnder(path, matches) : matches.test(name) ? [path] : [];
  });
}

const DEPLOYMENT_FILES = ["infra/main.bicep", "infra/environment.bicep", ...filesUnder("infra/modules", /\.bicep$/)];

describe("T-SEC-01 the two mocks are named in no client deployment file (FR-022, SIM-CON-10)", () => {
  it("fr_022 the deployment description is read: the three places the task names exist and are not empty", () => {
    expect(DEPLOYMENT_FILES).toEqual(expect.arrayContaining(["infra/main.bicep", "infra/environment.bicep"]));
    expect(DEPLOYMENT_FILES.length).toBeGreaterThan(5);
    for (const file of DEPLOYMENT_FILES) expect(readFileSync(file, "utf8").length, file).toBeGreaterThan(0);
  });

  it.each(DEPLOYMENT_FILES)("fr_022 %s names neither mock", (file) => {
    expect(readFileSync(file, "utf8")).not.toMatch(MOCK_NAMES);
  });

  it("fr_022 the package file list does not publish mocks, and no Dockerfile copies them", () => {
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as { files?: string[] };
    expect((packageJson.files ?? []).some((entry) => entry.includes("mocks"))).toBe(false);
    if (existsSync("Dockerfile")) expect(readFileSync("Dockerfile", "utf8")).not.toMatch(/COPY[^\n]*mocks/);
  });

  it.each([
    ["a resource named for the feeds mock", "resource app 'Microsoft.App/containerApps@2024-03-01' = { name: 'public-feeds-mock' }"],
    ["a part named for the portal mock", "param part string = 'mock-SYS-023'"],
    ["the folder of a mock", "image: 'registry/mocks/sys-013-public-feeds:1'"],
    ["the port of the portal mock", "targetPort: 3450"],
  ])("fr_022 a planted line is caught: %s", (_label, planted) => {
    expect(planted).toMatch(MOCK_NAMES);
    // The same check, run over a real file with the line added, fails.
    expect(`${readFileSync("infra/main.bicep", "utf8")}\n${planted}\n`).toMatch(MOCK_NAMES);
  });
});

describe("T-SEC-01 no product folder imports a module under mocks/ (NFR-INT-10, SIM-MCK-13)", () => {
  const productFiles = PRODUCT_FOLDERS.flatMap((folder) => filesUnder(folder, /\.(ts|tsx)$/));

  it("fr_022 the product folders are read: the file count is not zero", () => {
    expect(productFiles.length).toBeGreaterThan(50);
  });

  it("fr_022 no product file imports from mocks/", () => {
    const importing = productFiles.filter((file) => IMPORT_OF_MOCKS.test(readFileSync(file, "utf8")));
    expect(importing).toEqual([]);
  });

  it("fr_022 a planted import of a mock is caught by the same pattern", () => {
    expect('import { createPublicFeedsMock } from "../../mocks/sys-013-public-feeds/server";').toMatch(IMPORT_OF_MOCKS);
    expect('import { x } from "../../packages/mocks-helper/x";').not.toMatch(IMPORT_OF_MOCKS);
  });
});
