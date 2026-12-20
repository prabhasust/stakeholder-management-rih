// F-027 T017 (T-MCK-02; FR-039, RPT-01, RPT-10, SIM-MCK-02, SIM-MCK-18, SIM-M365-04, SIM-CON-10, NFR-INT-10): the
// reports mock accepts only this run's mock token with the run credential, gives no row to a viewer with no business
// role, calls nothing outside this computer, and records every field it receives by name and class, never its text.
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import net from "node:net";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { createStandaloneIdentity } from "../../mocks/reports/tokens";
import { callReports, queryRows, REPORT_PATH, rowsOf } from "../helpers/reports-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { isLoopbackHost } from "../support/block-outbound-network";

const VIEWER = FIXED_VIEWERS["V4-EXEC-RES"];
const TABLES = ["Organisations", "Stakeholders", "Interactions", "InteractionLinks", "InteractionTopics", "Commitments", "Risks", "ArtefactLinks"];

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const statusWith = async (options: Parameters<typeof callReports>[3]) => (await callReports(system.reports, "GET", REPORT_PATH, options)).status;

describe("T-MCK-02 only this run's mock token, with the run credential, is accepted", () => {
  it("a viewer's mock token with the run credential is accepted (grant)", async () => {
    expect(await statusWith({ viewer: VIEWER })).toBe(200);
  });

  it("a real-shaped Entra token gets 401", async () => {
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const claims = { aud: "https://analysis.windows.net/powerbi/api", oid: VIEWER, exp: Math.floor(Date.now() / 1000) + 3600 };
    const realShaped = `${part({ alg: "RS256", typ: "JWT", kid: "nOo3ZDrODXEK1jKWhXslHR_KXEg" })}.${part(claims)}.c2lnbmF0dXJl`;
    expect(await statusWith({ token: realShaped })).toBe(401);
  });

  it("a missing run credential, or one the mock did not issue, gets 401", async () => {
    expect(await statusWith({ viewer: VIEWER, runCredential: null })).toBe(401);
    expect(await statusWith({ viewer: VIEWER, runCredential: "MOCK-TOKEN-not-issued" })).toBe(401);
  });

  it("a mock token of another identity, and a token for the hub's audience, get 401", async () => {
    expect(await statusWith({ token: createStandaloneIdentity().issueToken(VIEWER) })).toBe(401);
    expect(await statusWith({ token: await system.tokenFor(VIEWER) })).toBe(401);
  });

  it.each(["V7-BOARD", "V8-ADMIN", "V9-COMPLIANCE", "V10-SUPPORT"] as const)("%s, with no business role, gets an empty table every time", async (viewer) => {
    for (const table of TABLES) {
      const reply = await queryRows(system.reports, table, { viewer: FIXED_VIEWERS[viewer] });
      expect(reply.status, table).toBe(200);
      expect(rowsOf(reply), table).toEqual([]);
    }
  });
});

describe("T-MCK-02 no outside address, no model", () => {
  it("reading every table makes no connection other than to loopback", async () => {
    const outside: string[] = [];
    const original = net.Socket.prototype.connect;
    net.Socket.prototype.connect = function watched(this: net.Socket, ...args: unknown[]): net.Socket {
      const first = Array.isArray(args[0]) ? args[0][0] : args[0];
      const host = typeof first === "object" && first !== null ? (first as { host?: string }).host : undefined;
      if (typeof first === "object" && first !== null && !("path" in first) && !isLoopbackHost(host)) outside.push(String(host));
      return (original as (...rest: unknown[]) => net.Socket).apply(this, args);
    } as typeof net.Socket.prototype.connect;
    try {
      for (const table of TABLES) expect((await queryRows(system.reports, table, { viewer: VIEWER })).status).toBe(200);
    } finally {
      net.Socket.prototype.connect = original;
    }
    expect(outside).toEqual([]);
  });

  it("imports only Node's own modules, the schema and YAML readers and repository files", () => {
    const files = readdirSync("mocks/reports").filter((name) => name.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const name of files) {
      const imports = [...readFileSync(join("mocks/reports", name), "utf8").matchAll(/from\s+["']([^"']+)["']/g)].map((match) => match[1]);
      for (const imported of imports) expect(/^(node:|\.|yaml$|ajv|ajv-formats$)/.test(imported), `${name} imports ${imported}`).toBe(true);
    }
  });
});

describe("RPT-10 every field received is recorded by name and class, never its text", () => {
  it("records the ids, headers and query of a read as general", async () => {
    await system.resetMocks();
    const requestId = randomUUID();
    await queryRows(system.reports, "Risks", { viewer: VIEWER, requestId });
    const [entry] = system.reports.mock.fieldLog(system.reports.runId);
    expect(entry.requestIdentifier).toBe(requestId);
    expect(entry.fieldNames).toEqual(["groupId", "datasetId", "x-ms-client-request-id", "x-srih-mock-run", "queries[].query", "serializerSettings.includeNulls"]);
    expect(new Set(entry.dataClasses)).toEqual(new Set(["general"]));
    expect(JSON.stringify(entry)).not.toContain("EVALUATE");
  });

  it("marks a field the contract does not have as unclassified, without its value", async () => {
    await system.resetMocks();
    await callReports(system.reports, "GET", `${REPORT_PATH}?filter=Wellingford`, { viewer: VIEWER });
    const [entry] = system.reports.mock.fieldLog(system.reports.runId);
    expect(entry.dataClasses[entry.fieldNames.indexOf("filter")]).toBe("unclassified");
    expect(JSON.stringify(entry)).not.toContain("Wellingford");
  });
});
