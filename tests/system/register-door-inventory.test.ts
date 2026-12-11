// F-014 T015 (TS-02; FR-028, NFR-SEC-D06): the register's door inventory on the started system.
// - Each of the 20 operations of the register contract answers a status it declares; none is unwired.
//   Unwired means 501, 503 with no fault set, or a bare 404 (no problem body) on a declared path, as F-013's inventory.
// - No other register route answers: an undeclared method or path under /api/v1/register gives a bare 404.
// - In particular there is no history door: GET /api/v1/register/{kind}/{id}/history is route-missing.
// This file passes for all of them; until a door is built it is named here.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { REGISTER_CONTRACT } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** F-014 19, the count by organisation type that F-051 added (ADR-F051-03), and reorderReferenceValues from F-034 (CR-06). */
const REGISTER_OPERATION_COUNT = 21;

/** A value for one path or query parameter, from its name and schema (as F-013's inventory fills them). */
function sampleValue(name: string, schema: Json): string {
  if (Array.isArray(schema.enum)) return String(schema.enum[0]);
  if (name === "list") return "role";
  if (schema.format === "uuid" || /id$/i.test(name)) return randomUUID();
  if (schema.type === "integer" || schema.type === "number") return String(schema.minimum ?? 1);
  if (schema.type === "boolean") return "false";
  return "sample";
}

async function engagerToken(): Promise<string> {
  const user = seededUsers().find((candidate) => candidate.roles.includes("engager"));
  if (!user) throw new Error("No seeded user holds engager.");
  return system.tokenFor(user.hubUserId);
}

const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));
const isRouteMissing = (reply: DoorReply) => reply.status === 404 && !isProblemBody(reply);

/** Every operation of the register contract, called once as an engager with sample values. */
async function inventory() {
  const document = loadContractFile(REGISTER_CONTRACT);
  const token = await engagerToken();
  const findings: string[] = [];
  const operations = operationsOf(document);
  for (const { method, path, operation } of operations) {
    const resolved = dereference(REGISTER_CONTRACT, operation) as Json;
    const pathItem = dereference(REGISTER_CONTRACT, (document.paths as Record<string, Json>)[path]) as Json;
    const parameters = [...((pathItem.parameters ?? []) as Json[]), ...((resolved.parameters ?? []) as Json[])];
    let filled = path;
    const query = new URLSearchParams();
    for (const parameter of parameters) {
      const value = sampleValue(String(parameter.name), (parameter.schema ?? {}) as Json);
      if (parameter.in === "path") filled = filled.replace(`{${String(parameter.name)}}`, encodeURIComponent(value));
      if (parameter.in === "query" && parameter.required === true) query.set(String(parameter.name), value);
    }
    const takesBody = resolved.requestBody !== undefined;
    const reply = await callBackend(system, token, method, `${filled}${query.size > 0 ? `?${query}` : ""}`, {
      ...(takesBody ? { body: {} } : {}),
      headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"" },
    });
    const declared = Object.keys((resolved.responses ?? {}) as Json);
    const name = `${method} ${path} (${String(resolved.operationId)})`;
    if (reply.status === 501) findings.push(`${name} → 501 not implemented`);
    else if (reply.status === 503) findings.push(`${name} → 503 unavailable with no fault set`);
    else if (isRouteMissing(reply)) findings.push(`${name} → 404 no route on a declared path`);
    else if (!declared.includes(String(reply.status)) && !declared.includes("default")) findings.push(`${name} → ${reply.status} not declared`);
  }
  return { count: operations.length, findings };
}

describe("TS-02 the register's door inventory (FR-028)", () => {
  it("fr_028 the register contract has 20 operations, and each answers a declared status: 0 unwired", async () => {
    const { count, findings } = await inventory();
    expect(count).toBe(REGISTER_OPERATION_COUNT);
    expect(findings).toEqual([]);
  }, 120_000);

  it("fr_028 there is no history door: GET /api/v1/register/{kind}/{id}/history is route-missing", async () => {
    const token = await engagerToken();
    for (const kind of ["people", "organisations"]) {
      const reply = await callBackend(system, token, "GET", `/api/v1/register/${kind}/${randomUUID()}/history`);
      expect(isRouteMissing(reply), `${kind} ${reply.status}`).toBe(true);
    }
  });

  it("fr_028 the backend serves no register route outside the contract", async () => {
    const token = await engagerToken();
    const undeclared: Array<[string, string]> = [
      ["DELETE", `/api/v1/register/people/${randomUUID()}`],
      ["DELETE", `/api/v1/register/organisations/${randomUUID()}`],
      ["PUT", `/api/v1/register/people/${randomUUID()}`],
      ["GET", "/api/v1/register/people"],
      ["GET", "/api/v1/register/export"],
      // Left out of F-014 on purpose, each carried elsewhere: the duplicate merge (FS-R2-03, Release 2), the owner-changed
      // notification (FS-NOT-07, F-032) and the administrator's screens (FS-ADM-01, F-034) have no register door here.
      // The real directorate restructure (SYN-SAF-05, P-02) is a person's: nothing in the register plays it.
      ["POST", `/api/v1/register/people/${randomUUID()}/merge`],
      ["POST", `/api/v1/register/people/${randomUUID()}/notify`],
      ["GET", "/api/v1/register/admin"],
    ];
    for (const [method, path] of undeclared) {
      const reply = await callBackend(system, token, method, path);
      expect(isRouteMissing(reply), `${method} ${path} ${reply.status}`).toBe(true);
    }
  });
});
