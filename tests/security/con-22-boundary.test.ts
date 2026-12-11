// The mock stays test code and the answer key stays with the tests (F-040 FR-022, FR-028; SIM-MCK-18, SIM-PRN-13).
// Tests: T-MCK-09 and T-KEY-02 (the key trace is the method of assistant-answer-key-isolation.test.ts).
import "../support/offline-setup";
import fs, { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { request } from "node:https";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { connectorFor, hubMessage, valueOf } from "../helpers/con-22-connector";
import { startMessagingHarness } from "../helpers/con-22-harness";

function filesUnder(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (name === "node_modules" || name === "dist") return [];
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}
const sourcesUnder = (directory: string) => filesUnder(directory).filter((path) => /\.(ts|tsx)$/.test(path));

describe("t_mck_09 the mock is not part of the product", () => {
  it("has its own folder, apart from the connector's", () => {
    expect(sourcesUnder("connectors/azure-integration").length).toBeGreaterThan(0);
    expect(sourcesUnder("mocks/azure-integration").length).toBeGreaterThan(0);
  });

  it("is imported by no product code, and the connector imports no mock at all", () => {
    const imports = (directory: string, pattern: RegExp) => sourcesUnder(directory).filter((path) => pattern.test(readFileSync(path, "utf8")));
    for (const directory of ["apps", "services", "packages", "connectors"]) {
      expect(imports(directory, /(from|import\(|import)\s*["'][^"']*mocks\/azure-integration/), directory).toEqual([]);
    }
    expect(imports("connectors/azure-integration", /(from|import\(|import)\s*["'][^"']*mocks\//)).toEqual([]);
  });

  it("serves no route for its test controls (threat T-05)", async () => {
    const harness = await startMessagingHarness();
    try {
      const statusOf = (path: string, method: string) => new Promise<number | undefined>((resolve, reject) => {
        request(`${harness.url}${path}`, { method, ca: harness.certificatePem }, (reply) => { reply.resume(); resolve(reply.statusCode); })
          .on("error", reject).end();
      });
      for (const path of ["/_srih/empty", "/_srih/force-reply", "/_srih/request-log", `/v1/mock-runs/${harness.runId}/fault`]) {
        expect(await statusOf(path, "PUT"), path).toBe(404);
        expect(await statusOf(path, "GET"), path).toBe(404);
      }
    } finally {
      await harness.close();
    }
  }, 60_000);

  it("is named by no deployment template", () => {
    const templates = filesUnder("infra").filter((path) => /\.(bicep|json)$/.test(path));
    expect(templates.length).toBeGreaterThan(0);
    expect(templates.filter((path) => /mocks\/azure-integration|messaging-mock|simulated-messaging/.test(readFileSync(path, "utf8")))).toEqual([]);
  });
});

describe("t_key_02 neither the connector nor the mock opens the answer key", () => {
  let opened: string[] = [];
  // Wraps the functions that open a file and records the path each is given; they still read the file.
  function traceReads(): void {
    opened = [];
    for (const name of ["readFileSync", "openSync", "createReadStream"] as const) {
      const original = fs[name] as (...args: unknown[]) => unknown;
      vi.spyOn(fs, name as "readFileSync").mockImplementation(((...args: unknown[]) => { opened.push(String(args[0])); return original(...args); }) as never);
    }
    // Modules that import { readFileSync } by name see the wrapper only after this call.
    syncBuiltinESMExports();
  }
  afterEach(() => { vi.restoreAllMocks(); syncBuiltinESMExports(); });

  it("while the mock starts and the connector publishes, receives and lists", async () => {
    traceReads();
    const harness = await startMessagingHarness();
    try {
      const connector = connectorFor(harness);
      valueOf(await connector.publishToQueue({ message: hubMessage() }));
      valueOf(await connector.receive({ from: "queue", maxMessages: 3 }));
      valueOf(await connector.listHeldAside());
    } finally {
      await harness.close();
    }
    // The trace saw the mock's seed being read, so an empty list below means something.
    expect(opened.some((path) => path.endsWith("sys-020.json"))).toBe(true);
    expect(opened.filter((path) => path.includes("answer-key"))).toEqual([]);
  }, 60_000);

  it.each(["connectors/azure-integration", "mocks/azure-integration"])("%s does not name the folder", (directory) => {
    expect(sourcesUnder(directory).filter((path) => readFileSync(path, "utf8").includes("answer-key"))).toEqual([]);
  });
});
