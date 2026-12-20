// F-033 T028, boundary part (TS-35; FR-046, NFR-INT-09, NFR-INT-10, SIM-CON-10, SIM-MCK-18): both mocks speak TLS 1.2 or
// higher only, are named by no client deployment file, are imported by no product module, and sit in folders apart
// from the connectors that talk to them.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createExcelWorkbooksMock } from "../../mocks/excel-workbooks/server";
import { createOnenoteNotesMock } from "../../mocks/onenote-notes/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { handshake, plainHttp } from "../helpers/tls-probe";

const listening: Array<{ name: string; port: number; close: () => Promise<void> }> = [];
beforeAll(async () => {
  const manager = new MockRunManager();
  for (const [name, mock] of [["notes", createOnenoteNotesMock({ manager })], ["workbooks", createExcelWorkbooksMock({ manager })]] as const) {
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

describe("TLS 1.2 or higher only (NFR-INT-09)", () => {
  it("completes a TLS 1.2 handshake and refuses TLS 1.1 and plain http, on both mocks", async () => {
    expect(listening).toHaveLength(2);
    for (const started of listening) {
      expect(await handshake("TLSv1.2", started.port), started.name).toBe(true);
      expect(await handshake("TLSv1.1", started.port), started.name).toBe(false);
      expect(await plainHttp(started.port, "/v1.0/me/onenote/notebooks"), started.name).toBe("refused");
    }
  });
});

describe("apart from product code and never deployed to a client (NFR-INT-10, SIM-CON-10)", () => {
  it("keeps mock code and connector code in separate folders: no connector file imports a mock", () => {
    for (const folder of ["mocks/onenote-notes", "mocks/excel-workbooks"]) {
      expect(sourceFiles(folder).length, folder).toBeGreaterThan(0);
      for (const file of sourceFiles(folder)) expect(file, "a mock file lives under connectors/").not.toMatch(/^connectors\//);
    }
    for (const folder of ["connectors/onenote-notes", "connectors/excel-workbooks"]) {
      for (const file of sourceFiles(folder)) expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?mocks\//);
    }
  });

  it("has no product module that imports either mock", () => {
    const productFolders = ["connectors", "services", "apps", "packages"].filter(existsSync);
    expect(productFolders.length).toBeGreaterThan(0);
    for (const folder of productFolders) {
      for (const file of sourceFiles(folder)) expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?mocks\/(onenote-notes|excel-workbooks)\b/);
    }
  });

  it("is named by no client deployment file: the client templates, the deployment inventory, the package file list or a Dockerfile", () => {
    const named = /onenote-notes|excel-workbooks|\b3453\b|\b3454\b/; // F-033 mock ports after DEC-F033-MERGE-01 (3449 and 3450 belong to F-027 and F-037)
    const infraFiles = (directory: string): string[] => {
      if (!existsSync(directory)) return [];
      return readdirSync(directory).flatMap((name) => {
        const path = join(directory, name);
        if (statSync(path).isDirectory()) return infraFiles(path);
        // The mock hub's own templates are test infrastructure, not client deployment (F-017 uses the same rule).
        return /\.(bicep|json|ya?ml)$/.test(name) && !path.includes("mock-") ? [path] : [];
      });
    };
    const clientFiles = infraFiles("infra");
    expect(clientFiles.length).toBeGreaterThan(0);
    for (const file of clientFiles) expect(readFileSync(file, "utf8"), file).not.toMatch(named);
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as { files?: string[] };
    expect((packageJson.files ?? []).some((entry) => entry.includes("mocks"))).toBe(false);
    if (existsSync("Dockerfile")) expect(readFileSync("Dockerfile", "utf8")).not.toMatch(/COPY[^\n]*mocks/);
  });
});
