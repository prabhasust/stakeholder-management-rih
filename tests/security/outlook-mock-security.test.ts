// F-017 T013 (T-SEC-01, T-TLS-01 mock part; FR-029, FR-030, SIM-MCK-18, SIM-CON-10, NFR-INT-10): both Outlook mocks
// speak TLS 1.2 or higher only, are never deployed to a client, and no product code imports them.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createOutlookCalendarMock } from "../../mocks/outlook-calendar/server";
import { createOutlookMailMock } from "../../mocks/outlook-mail/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { handshake, plainHttp } from "../helpers/tls-probe";

const listening: Array<{ name: string; port: number; close: () => Promise<void> }> = [];
beforeAll(async () => {
  const manager = new MockRunManager();
  for (const [name, mock] of [["mail", createOutlookMailMock({ manager })], ["calendar", createOutlookCalendarMock({ manager })]] as const) {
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

describe("T-TLS-01 (mock part) TLS 1.2 or higher only", () => {
  it("completes a TLS 1.2 handshake and refuses TLS 1.1 and plain http, on both mocks", async () => {
    expect(listening).toHaveLength(2);
    for (const started of listening) {
      expect(await handshake("TLSv1.2", started.port), started.name).toBe(true);
      expect(await handshake("TLSv1.1", started.port), started.name).toBe(false);
      expect(await plainHttp(started.port, "/v1.0/me/events/AAMkAD-X"), started.name).toBe("refused");
    }
  });
});

describe("T-SEC-01 apart from product code and never deployed to a client", () => {
  it("keeps each mock and its connector in separate folders", () => {
    for (const name of ["outlook-mail", "outlook-calendar"]) {
      expect(sourceFiles(`mocks/${name}`).length, name).toBeGreaterThan(0);
      expect(sourceFiles(`connectors/${name}`).length, name).toBeGreaterThan(0);
    }
  });

  it("has no product code importing a mock, checked by the dependency-cruiser rule over the new folders", () => {
    const folders = ["connectors/outlook-mail", "connectors/outlook-calendar", "services/bff/src"].filter(existsSync);
    const output = execFileSync("npx", ["depcruise", "--config", ".dependency-cruiser.cjs", "--output-type", "err", ...folders], { encoding: "utf8" });
    expect(output).not.toMatch(/product-code-never-imports-mocks/);
    for (const folder of folders) {
      for (const file of sourceFiles(folder)) expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?mocks\//);
    }
  });

  it("is named by no client deployment file: the client templates, the package file list or a Dockerfile", () => {
    const bicep = (directory: string) => (existsSync(directory) ? readdirSync(directory).filter((name) => name.endsWith(".bicep")).map((name) => join(directory, name)) : []);
    const clientTemplates = [...bicep("infra"), ...bicep("infra/modules").filter((path) => !path.includes("mock-"))];
    expect(clientTemplates.length).toBeGreaterThan(0);
    for (const file of clientTemplates) expect(readFileSync(file, "utf8"), file).not.toMatch(/outlook-mail|outlook-calendar|3445|3446/);
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as { files?: string[] };
    expect((packageJson.files ?? []).some((entry) => entry.includes("mocks"))).toBe(false);
    if (existsSync("Dockerfile")) expect(readFileSync("Dockerfile", "utf8")).not.toMatch(/COPY[^\n]*mocks/);
  });
});
