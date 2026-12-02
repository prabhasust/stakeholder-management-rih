// Mock code and connector code stay apart (T-SEC-01; FR-035, SIM-CON-10, SIM-MCK-18, NFR-INT-10).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("T-SEC-01 no product code imports a mock", () => {
  it.each(["apps", "services", "connectors", "packages"])("%s imports nothing from mocks/", (directory) => {
    for (const file of sourceFiles(directory)) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?mocks\//);
    }
  });
});

describe("T-SEC-01 mock code and connector code are in separate folders", () => {
  it("keeps the records mock under mocks/record-store and the connector under connectors/record-store", () => {
    expect(sourceFiles("mocks/record-store").length).toBeGreaterThan(0);
    expect(sourceFiles("connectors/record-store").length).toBeGreaterThan(0);
    for (const file of sourceFiles("connectors/record-store")) expect(file.startsWith("mocks/")).toBe(false);
  });

  it("has no mock-record-store file under connectors/ and no connector file under mocks/record-store/", () => {
    for (const file of sourceFiles("mocks/record-store")) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?connectors\/record-store\//);
    }
  });
});

describe("T-SEC-01 the mock is in no deployable list", () => {
  it("is named by no package file list and no deploy configuration", () => {
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as { files?: string[] };
    expect((packageJson.files ?? []).some((entry) => entry.includes("mocks"))).toBe(false);
    for (const file of ["Dockerfile", ".dockerignore"]) {
      if (existsSync(file)) expect(readFileSync(file, "utf8")).not.toMatch(/COPY[^\n]*mocks/);
    }
  });
});
