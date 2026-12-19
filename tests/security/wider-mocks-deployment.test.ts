// F-042 T015 (T-SEC-01; NFR-INT-09, NFR-INT-10, SIM-CON-10, SIM-MCK-18): the three wider-backend mocks speak TLS 1.2 or higher only,
// are named by no client deployment file, are imported by no product module, and sit in folders apart from the connectors that
// talk to them. Regression guard: the check that no deployment file names a mock is shown to catch one that does (mutation).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { createStandaloneWiderIdentity } from "../../mocks/shared/wider-identity";
import { createWarehouseMock } from "../../mocks/data-warehouse/server";
import { createDatabaseMock } from "../../mocks/reference-database/server";
import { createReportingMock } from "../../mocks/reporting-tool/server";
import { handshake, plainHttp } from "../helpers/tls-probe";

const MOCK_FOLDERS = ["mocks/data-warehouse", "mocks/reference-database", "mocks/reporting-tool"];
const CONNECTOR_FOLDERS = ["connectors/data-warehouse", "connectors/reference-database", "connectors/reporting-tool"];
// What a client deployment file must never name: the three mock folders and their ports (3455 to 3457).
const NAMED = /mocks\/data-warehouse|mocks\/reference-database|mocks\/reporting-tool|data-warehouse-mock|database-mock|reporting-mock|\b345[567]\b/;

const listening: Array<{ name: string; port: number; close: () => Promise<void> }> = [];
beforeAll(async () => {
  const manager = new MockRunManager();
  const identity = createStandaloneWiderIdentity();
  for (const [name, mock] of [
    ["warehouse", createWarehouseMock({ manager, identity })],
    ["database", createDatabaseMock({ manager, identity })],
    ["reporting", createReportingMock({ manager, identity })],
  ] as const) {
    mock.createRun();
    const started = await mock.listen(0);
    listening.push({ name, port: Number(new URL(started.url).port), close: started.close });
  }
});
afterAll(async () => { for (const started of listening) await started.close(); });

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

function infraFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return infraFiles(path);
    // The mock hub's own templates are test infrastructure, not client deployment (F-017 uses the same rule).
    return /\.(bicep|json|ya?ml)$/.test(name) && !path.includes("mock-") ? [path] : [];
  });
}

/** The client deployment files that name one of the mocks, given the text of each. */
export function filesNamingAMock(files: ReadonlyArray<{ path: string; text: string }>): string[] {
  return files.filter((file) => NAMED.test(file.text)).map((file) => file.path);
}

describe("TLS 1.2 or higher only (NFR-INT-09)", () => {
  it("completes a TLS 1.2 handshake and refuses TLS 1.1 and plain http, on all three mocks", async () => {
    expect(listening).toHaveLength(3);
    for (const started of listening) {
      expect(await handshake("TLSv1.2", started.port), started.name).toBe(true);
      expect(await handshake("TLSv1.1", started.port), started.name).toBe(false);
      expect(await plainHttp(started.port, "/_srih/health"), started.name).toBe("refused");
    }
  });
});

describe("T-SEC-01 apart from product code and never deployed to a client (NFR-INT-10, SIM-CON-10)", () => {
  it("keeps mock code and connector code in separate folders: no connector file imports a mock", () => {
    for (const folder of MOCK_FOLDERS) expect(sourceFiles(folder).length, folder).toBeGreaterThan(0);
    for (const folder of CONNECTOR_FOLDERS) {
      expect(sourceFiles(folder).length, folder).toBeGreaterThan(0);
      for (const file of sourceFiles(folder)) expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?mocks\//);
    }
  });

  it("has no product module that imports one of the mocks", () => {
    for (const folder of ["connectors", "services", "apps", "packages"].filter(existsSync)) {
      for (const file of sourceFiles(folder)) {
        expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?mocks\/(data-warehouse|reference-database|reporting-tool)\b/);
      }
    }
  });

  it("is named by no client deployment file: the client templates, the package file list or a Dockerfile", () => {
    const clientFiles = infraFiles("infra");
    expect(clientFiles.length).toBeGreaterThan(0);
    expect(filesNamingAMock(clientFiles.map((path) => ({ path, text: readFileSync(path, "utf8") })))).toEqual([]);
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as { files?: string[] };
    expect((packageJson.files ?? []).some((entry) => entry.includes("mocks"))).toBe(false);
    if (existsSync("Dockerfile")) expect(readFileSync("Dockerfile", "utf8")).not.toMatch(/COPY[^\n]*mocks/);
  });

  it("mutation: a planted mocks/data-warehouse path in a copy of a deployment file is caught", () => {
    const [first] = infraFiles("infra");
    const planted = `${readFileSync(first, "utf8")}\n# COPY mocks/data-warehouse /app/mocks/data-warehouse\n`;
    expect(filesNamingAMock([{ path: first, text: planted }])).toEqual([first]);
  });
});
