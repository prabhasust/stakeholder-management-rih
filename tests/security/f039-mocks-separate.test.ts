// T-MCK-07 (F-039 FR-027, NFR-INT-10, SIM-MCK-18, SIM-CON-10; regression guard): the three mocks stay test code. No
// product code imports them, no deployment template names them, and none accepts or issues a credential that works on a
// real system. The mutation of the task (a connector imports a mock) is run below against the same scan on a snippet.
import "../support/offline-setup";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { realLookingToken, startDynamicsMockAlone, startPortalMockAlone, callDynamics, ACCOUNTS_PATH, LIST_SUBMISSIONS } from "../helpers/f039-mock-harness";

const MOCK_FOLDERS = ["mocks/dynamics-365", "mocks/power-pages", "mocks/power-apps-client"];
const MOCK_IMPORT = /(from|import\(|import)\s*["'][^"']*mocks\/(dynamics-365|power-pages|power-apps-client)/;
const ANY_MOCK_IMPORT = /(from|import\(|import)\s*["'][^"']*mocks\//;
const PRODUCT_FOLDERS = ["apps", "services", "packages", "connectors"];

function filesUnder(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (name === "node_modules" || name === "dist") return [];
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}
const sourcesUnder = (directory: string) => filesUnder(directory).filter((path) => /\.(ts|tsx)$/.test(path));
const filesImporting = (directory: string, pattern: RegExp) => sourcesUnder(directory).filter((path) => pattern.test(readFileSync(path, "utf8")));

describe("t_mck_07 the mocks are not part of the product", () => {
  it("have their own folders", () => {
    for (const folder of MOCK_FOLDERS) expect(sourcesUnder(folder).length, folder).toBeGreaterThan(0);
  });

  it("are imported by no product code", () => {
    for (const directory of PRODUCT_FOLDERS) expect(filesImporting(directory, MOCK_IMPORT), directory).toEqual([]);
  });

  it("are imported by none of the three connectors, which import no mock at all", () => {
    for (const directory of ["connectors/dynamics-365", "connectors/power-pages", "connectors/power-apps"]) {
      expect(filesImporting(directory, ANY_MOCK_IMPORT), directory).toEqual([]);
    }
  });

  it("the scan finds a connector file that imports a mock (the task's mutation)", () => {
    const mutated = 'import { createDynamicsMock } from "../../mocks/dynamics-365/server";';
    expect(MOCK_IMPORT.test(mutated)).toBe(true);
    expect(ANY_MOCK_IMPORT.test(mutated)).toBe(true);
    expect(MOCK_IMPORT.test('import { readCatalogueEntry } from "../shared/catalogue-entry";')).toBe(false);
  });

  it("are named by no deployment template", () => {
    const templates = filesUnder("infra").filter((path) => /\.(bicep|json|ya?ml)$/.test(path));
    expect(templates.length).toBeGreaterThan(0);
    const named = /mocks\/(dynamics-365|power-pages|power-apps-client)|dynamics-365-mock|portal-site-mock|app-client-mock|simulated-power-platform/;
    expect(templates.filter((path) => named.test(readFileSync(path, "utf8")))).toEqual([]);
  });
});

describe("t_mck_07 no mock accepts or issues a credential that works on a real system", () => {
  it("issues no token: none of the mock folders signs anything", () => {
    const signing = /createSign|\.sign\(|signUserAccessToken|SignJWT/;
    for (const folder of MOCK_FOLDERS) expect(filesImporting(folder, signing), folder).toEqual([]);
  });

  it("refuse a real-looking token", async () => {
    const dynamics = await startDynamicsMockAlone();
    const portal = await startPortalMockAlone();
    try {
      expect((await callDynamics(dynamics, ACCOUNTS_PATH, { token: realLookingToken() })).status).toBe(401);
      expect((await callDynamics(portal, LIST_SUBMISSIONS, { token: realLookingToken() })).status).toBe(401);
    } finally {
      await dynamics.close();
      await portal.close();
    }
  });
});
