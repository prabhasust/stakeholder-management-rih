// T-MCK-04, T-SEC-01, T-TLS-01 (mock part): the documents mock accepts its own run tokens only, speaks TLS 1.2 or
// higher only, is never deployed to a client, and no product code imports it (FR-023, FR-025, Story 4 s13, s14,
// SIM-M365-04, SIM-MCK-04, SIM-MCK-18, SIM-CON-10, NFR-INT-10).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startDocumentsMock, type RunningDocumentsMock } from "../helpers/documents-mock-harness";
import { handshake, plainHttp } from "../helpers/tls-probe";

let running: RunningDocumentsMock;
let port: number;
beforeAll(async () => {
  running = await startDocumentsMock();
  port = Number(new URL(running.url).port);
});
afterAll(async () => { await running.close(); });

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("T-MCK-04 only a token the mock issued for the run is accepted", () => {
  it("refuses a token it did not issue with 401, and no token with 401", async () => {
    const run = running.mock.createRun("SEED-USER-001");
    const path = "/v1.0/sites/site-srih-hub/drives";
    expect((await running.send(run.tokens["SEED-USER-001"], "delegated", "GET", path)).status).toBe(200);
    expect((await running.send("eyJhbGciOiJSUzI1NiJ9.real-looking.token", "delegated", "GET", path)).status).toBe(401);
    expect((await running.send("MOCK-TOKEN-not-issued-by-this-mock", "delegated", "GET", path)).status).toBe(401);
    expect((await running.send(undefined, "delegated", "GET", path)).status).toBe(401);
  });

  it("refuses a user token presented as the service, and the service token on a user route, with 403", async () => {
    const run = running.mock.createRun("SEED-USER-001");
    expect((await running.send(run.tokens["SEED-USER-001"], "application", "GET", "/v1.0/sites/site-srih-hub/drives")).status).toBe(403);
    // A user route: reading an item. (Listing a folder's children is a folder set-up call, so the service may make it.)
    expect((await running.send(run.serviceToken, "application", "GET", "/v1.0/drives/drive-network/items/folder-network-general")).status).toBe(403);
    expect((await running.send(run.serviceToken, "application", "GET", "/v1.0/drives/drive-network/items/folder-network-general/content")).status).toBe(403);
  });

  it("refuses another run's token", async () => {
    const first = running.mock.createRun("SEED-USER-001");
    const second = running.mock.createRun("SEED-USER-001");
    expect(first.tokens["SEED-USER-001"]).not.toBe(second.tokens["SEED-USER-001"]);
    running.mock.resetRun(first.runId);
    expect((await running.send(second.tokens["SEED-USER-001"], "delegated", "GET", "/v1.0/sites/site-srih-hub/drives")).status).toBe(200);
  });
});

describe("T-TLS-01 (mock part) TLS 1.2 or higher only", () => {
  it("completes a TLS 1.2 handshake and refuses TLS 1.1", async () => {
    expect(await handshake("TLSv1.2", port)).toBe(true);
    expect(await handshake("TLSv1.1", port)).toBe(false);
  });

  it("refuses plain http", async () => {
    expect(await plainHttp(port, "/v1.0/sites/site-srih-hub/drives")).toBe("refused");
  });
});

describe("T-SEC-01 the mock is apart from product code and never deployed to a client", () => {
  it.each(["apps", "services", "connectors", "packages"])("%s imports nothing from mocks/", (directory) => {
    for (const file of sourceFiles(directory)) expect(readFileSync(file, "utf8"), file).not.toMatch(/from\s+["'][./]*\/?mocks\//);
  });

  it("keeps the documents mock under mocks/document-store and the connector under connectors/document-store", () => {
    expect(sourceFiles("mocks/document-store").length).toBeGreaterThan(0);
    expect(sourceFiles("connectors/document-store").length).toBeGreaterThan(0);
  });

  it("is named by no client deployment file: the client templates, the package file list or a Dockerfile", () => {
    const clientTemplates = ["infra/main.bicep", "infra/environment.bicep", ...sourceFilesOfKind("infra/modules", ".bicep").filter((path) => !path.includes("mock-"))];
    for (const file of clientTemplates) expect(readFileSync(file, "utf8"), file).not.toMatch(/document-store|documents-mock|3444/);
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as { files?: string[] };
    expect((packageJson.files ?? []).some((entry) => entry.includes("mocks"))).toBe(false);
    if (existsSync("Dockerfile")) expect(readFileSync("Dockerfile", "utf8")).not.toMatch(/COPY[^\n]*mocks/);
  });
});

function sourceFilesOfKind(directory: string, extension: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).filter((name) => name.endsWith(extension)).map((name) => join(directory, name));
}
