// F-024 T027 (TS-02; FR-025, SC-011, NFR-INT-09, SIM-MCK-16): the document doors are served when the system is started.
// Fully green at T091: until each door is built its operation answers with no route, and this file fails as expected.
// - All 15 operations of the contract answer through `startSystem()` with a status the contract declares: a bare 404 (no
//   problem body) means the route is missing, and 501 or 503 with no fault set means the door is not wired.
// - The doors built are exactly the 15 operations (the inventory lists exactly them) and sit under two prefixes.
// - With no valid token each is 401.
// - `/documents/{driveId}/{itemId}` is served by the started web app.
// - Only F-024's doors write `srih_documentlink` and `srih_documenthistory`: no other backend source names their
//   writers, and F-013's generic doors refuse both tables.
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { DOCUMENT_CONTRACT } from "../support/document-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));
const isRouteMissing = (reply: DoorReply) => reply.status === 404 && !isProblemBody(reply);

/** A value for a path parameter, from its name: a word the door's own limits accept, or a new id. */
function sampleFor(name: string): string {
  const words: Record<string, string> = { table: "person", key: "documents.types", driveId: "sample-drive", itemId: "sample-item" };
  return words[name] ?? randomUUID();
}

function declaredOperations() {
  return operationsOf(loadContractFile(DOCUMENT_CONTRACT)).map(({ method, path, operation }) => {
    const resolved = dereference(DOCUMENT_CONTRACT, operation) as Json;
    return {
      method,
      path: path.replace(/\{([^}]+)\}/g, (_whole, name: string) => sampleFor(name)),
      name: String(resolved.operationId),
      takesBody: resolved.requestBody !== undefined,
      declared: Object.keys((resolved.responses ?? {}) as Json),
    };
  });
}

const callAs = (token: string, operation: ReturnType<typeof declaredOperations>[number]) =>
  callBackend(system, token, operation.method, operation.path, {
    ...(operation.takesBody ? { body: {} } : {}),
    headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"" },
  });

describe("TS-02 the document doors' inventory (FR-025)", () => {
  it("fr_025 the contract has exactly 15 operations, 5 read and 10 write", () => {
    const kinds = operationsOf(loadContractFile(DOCUMENT_CONTRACT)).map(({ operation }) => String((dereference(DOCUMENT_CONTRACT, operation) as Json)["x-srih-door-kind"]));
    expect(kinds).toHaveLength(15);
    expect(kinds.filter((kind) => kind === "read")).toHaveLength(5);
    expect(kinds.filter((kind) => kind === "write")).toHaveLength(10);
  });

  it("fr_025 each of the 15 operations is routed and answers a status the contract declares", async () => {
    const operations = declaredOperations();
    const lead = seededUsers().find((user) => user.roles.includes("se_lead"))!;
    const token = await system.tokenFor(lead.hubUserId);
    const findings: string[] = [];
    for (const operation of operations) {
      const reply = await callAs(token, operation);
      if (reply.status === 501) findings.push(`${operation.name} → 501`);
      else if (reply.status === 503) findings.push(`${operation.name} → 503`);
      else if (isRouteMissing(reply)) findings.push(`${operation.name} → no route`);
      else if (!operation.declared.includes(String(reply.status))) findings.push(`${operation.name} → ${reply.status} not declared`);
    }
    expect(operations).toHaveLength(15);
    expect(findings).toEqual([]);
  }, 120_000);

  it("fr_025 with no valid token every operation is 401", async () => {
    for (const operation of declaredOperations()) {
      const reply = await callAs("not-a-token", operation);
      expect(reply.status, operation.name).toBe(401);
    }
  });

  it("fr_025 every path of the contract is under /api/v1/documents, /api/v1/record-documents or /api/v1/document-settings", () => {
    for (const { path } of operationsOf(loadContractFile(DOCUMENT_CONTRACT))) {
      expect(/^\/api\/v1\/(documents|record-documents|document-settings)(\/|$)/.test(path), path).toBe(true);
    }
  });
});

describe("TS-02 the document page is served by the web app (NFR-INT-09)", () => {
  it("nfr_int_09 /documents/{driveId}/{itemId} is served by the started web app", async () => {
    const reply = await sendRequest(system.certificate, `${system.addresses["web-app"]}/documents/sample-drive/sample-item`, { method: "GET", headers: {} });
    expect(reply.status).toBe(200);
    expect(reply.text).toContain('<div id="root">');
  });
});

describe("TS-02 only F-024's doors write the two new tables (SIM-MCK-16)", () => {
  const sourceFiles = (folder: string): string[] => readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith(".ts") ? [path] : [];
  });
  /** The files allowed to write them: the document doors and the document module of the backend, and the connector's own table map. */
  const mayWrite = (path: string) => /services\/bff\/src\/(documents\/|api\/document-)/.test(path);

  it("sim_mck_16 no backend source outside F-024's documents writes a document link or a document history row", () => {
    const writers = sourceFiles("services/bff/src").filter((path) => !mayWrite(path)
      && /\b(document-link|document-history|srih_documentlinks|srih_documenthistories)\b/.test(readFileSync(path, "utf8")));
    expect(writers).toEqual([]);
  });

  it.each(["document-link", "document-history"])("sim_mck_16 F-013's generic doors refuse the %s table", async (table) => {
    const lead = seededUsers().find((user) => user.roles.includes("se_lead"))!;
    const token = await system.tokenFor(lead.hubUserId);
    const list = await callBackend(system, token, "GET", `/api/v1/records/${table}?fields=id&pageSize=10`);
    expect([400, 403, 404], list.text).toContain(list.status);
    expect(list.body?.records, table).toBeUndefined();
    const one = await callBackend(system, token, "GET", `/api/v1/records/${table}/${randomUUID()}?fields=id`);
    expect([400, 403, 404], one.text).toContain(one.status);
  });
});
