// F-032 T033, separation part (T-SEC-01, T-MCK-16; FR-032, SIM-MCK-18, SIM-CON-10, NFR-INT-09, NFR-INT-10): the Teams mock
// speaks TLS 1.2 or higher only, is named by no client deployment file, is imported by no product module, and sits in a
// folder apart from the connector that talks to Teams.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTeamsMock } from "../../mocks/teams/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { handshake, plainHttp } from "../helpers/tls-probe";

let port = 0;
let close: () => Promise<void>;
beforeAll(async () => {
  const started = await createTeamsMock({ manager: new MockRunManager() }).listen(0);
  port = Number(new URL(started.url).port);
  close = started.close;
});
afterAll(async () => { await close?.(); });

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("TLS 1.2 or higher only (NFR-INT-09)", () => {
  it("completes a TLS 1.2 handshake and refuses TLS 1.1 and plain http", async () => {
    expect(await handshake("TLSv1.2", port)).toBe(true);
    expect(await handshake("TLSv1.1", port)).toBe(false);
    expect(await plainHttp(port, "/v1.0/users")).toBe("refused");
  });
});

describe("apart from product code and never deployed to a client (NFR-INT-10, SIM-CON-10)", () => {
  it("keeps the mock and the connector in separate folders: no connector file imports a mock", () => {
    expect(sourceFiles("mocks/teams").length).toBeGreaterThan(0);
    for (const file of sourceFiles("mocks/teams")) expect(file, "a mock file lives under connectors/").not.toMatch(/^connectors\//);
    for (const file of sourceFiles("connectors/teams")) expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?mocks\//);
  });

  it("has no product module that imports the Teams mock", () => {
    const productFolders = ["connectors", "services", "apps", "packages"].filter(existsSync);
    expect(productFolders.length).toBeGreaterThan(0);
    for (const folder of productFolders) {
      for (const file of sourceFiles(folder)) expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?mocks\/teams\b/);
    }
  });

  it("is named by no client deployment file: the client templates, the deployment inventory, the package file list or a Dockerfile", () => {
    const named = /teams-mock|mocks\/teams|\b3455\b/;
    const infraFiles = (directory: string): string[] => {
      if (!existsSync(directory)) return [];
      return readdirSync(directory).flatMap((name) => {
        const path = join(directory, name);
        if (statSync(path).isDirectory()) return infraFiles(path);
        // The mock hub's own templates are test infrastructure, not client deployment (F-017 and F-033 use the same rule).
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
