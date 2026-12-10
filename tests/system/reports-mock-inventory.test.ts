// F-027 T017 (T-MCK-08; FR-041, SIM-MCK-18, NFR-INT-10): the reports mock is test code only. It is in no client
// deployment, no product file imports a mock, and it lives apart from the connector.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function filesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return name === "node_modules" || name === "dist" ? [] : filesUnder(path);
    return [path];
  });
}

const importsAMock = (source: string): boolean => /(from\s+|import\s*\(\s*)["'][^"']*\/mocks\//.test(source);

describe("T-MCK-08 the reports mock stays apart from product code and is never deployed", () => {
  it("lives in its own folder, apart from the connector", () => {
    expect(existsSync("mocks/reports/server.ts")).toBe(true);
    expect(existsSync("connectors/reports/server.ts")).toBe(false);
  });

  it.each(["connectors", "services", "packages"])("no file under %s imports from mocks/", (folder) => {
    const sources = filesUnder(folder).filter((path) => /\.(ts|tsx)$/.test(path));
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.filter((path) => importsAMock(readFileSync(path, "utf8")))).toEqual([]);
  });

  it("is named by no client deployment file: the client templates, the package file list or a Dockerfile", () => {
    const templates = filesUnder("infra").filter((path) => path.endsWith(".bicep") && !path.includes("mock-"));
    expect(templates.length).toBeGreaterThan(0);
    for (const file of templates) expect(readFileSync(file, "utf8"), file).not.toMatch(/mocks\/reports|reports-mock|3449/);
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as { files?: string[] };
    expect((packageJson.files ?? []).some((entry) => entry.includes("mocks"))).toBe(false);
    if (existsSync("Dockerfile")) expect(readFileSync("Dockerfile", "utf8")).not.toMatch(/COPY[^\n]*mocks/);
  });

  it("is not blind: a planted import is seen", () => {
    expect(importsAMock('import { createReportsMock } from "../../mocks/reports/server";')).toBe(true);
  });
});
