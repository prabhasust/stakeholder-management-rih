// T012 (TS-05; FR-003, FR-028, NFR-SEC-D06): on the started system, every operation of every served contract answers
// a status its contract declares when called as a seeded user allowed to use it. An operation is unwired when it
// answers 501, 503 with no fault set, or a bare 404 (no problem body) on a path the contract declares. Each finding is
// named `METHOD path (operationId)`. Also: no F-013 operation creates, changes or archives, and no `/api/test/` path
// answers in the command's system (the proving write door is test-only, DEC-F013-01).
import { randomUUID } from "node:crypto";
import { request as httpsRequest } from "node:https";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { SERVED_CONTRACTS, type ServedContract } from "../../scripts/local-system/served-contracts";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { AI_CAPTURE_DOORS_NOT_BUILT } from "../support/ai-capture-doors";
import { ACTIVITY_DOORS_NOT_BUILT } from "../support/activity-doors";
import { COMMITMENT_DOORS_NOT_BUILT } from "../support/commitment-doors";
import { DATA_QUALITY_DOORS_NOT_BUILT } from "../support/data-quality-doors";
import { MIGRATION_DOORS_NOT_BUILT } from "../support/migration-doors";
import { F039_DOORS_NOT_BUILT, F039_DYNAMICS_DOORS_FAIL_CLOSED } from "../support/f039-doors";
import { seededGroupsOfRole } from "../support/seeded-access-settings";

let system: StartedSystem;
// Why a system for each test: the backend allows 120 calls a minute from one address, and the inventory alone now
// uses most of them, so a test after it would be answered 429 and prove nothing about its own paths.
beforeEach(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterEach(async () => { await system?.stop(); }, 60_000);

interface Reply { status: number; contentType: string }

/** One HTTP(S) call to a started part; HTTPS trusts only the local certificate. */
function call(url: string, method: string, headers: Record<string, string>, body?: string, certificate: Buffer = system.certificate): Promise<Reply> {
  if (url.startsWith("http://")) {
    return fetch(url, { method, headers, body }).then(async (reply) => {
      await reply.arrayBuffer();
      return { status: reply.status, contentType: reply.headers.get("content-type") ?? "" };
    });
  }
  return new Promise((done, fail) => {
    const outgoing = httpsRequest(url, { method, headers, ca: certificate }, (incoming) => {
      incoming.resume();
      incoming.on("end", () => done({ status: incoming.statusCode ?? 0, contentType: String(incoming.headers["content-type"] ?? "") }));
    });
    outgoing.on("error", fail);
    if (body !== undefined) outgoing.write(body);
    outgoing.end();
  });
}

/** A value for one path or query parameter, from its name and schema. */
function sampleValue(name: string, schema: Json): string {
  if (Array.isArray(schema.enum)) return String(schema.enum[0]);
  const samples: Record<string, string> = { table: "issue", key: "access.hiddenFields", jobId: "synthetic-test-job", itemRef: "item-0001" };
  if (samples[name]) return samples[name];
  if (schema.format === "uuid" || /id$/i.test(name)) return randomUUID();
  if (schema.format === "date-time") return new Date().toISOString();
  if (schema.type === "integer" || schema.type === "number") return String(schema.minimum ?? 1);
  if (schema.type === "boolean") return "false";
  return "sample";
}

/** The seeded user, by role, a backend operation is called as: one allowed to use it. */
function roleFor(path: string): string {
  // F-034 T-APRB-01: the administration doors are called as the hub administrator, the one role they allow.
  if (path.startsWith("/api/v1/access/settings") || path.startsWith("/api/v1/admin/") || path.includes("/scope-change")) return "hub_administrator";
  if (path.startsWith("/api/v1/access-log")) return "compliance_reviewer";
  if (path.startsWith("/v1/elevation-requests") || path.startsWith("/v1/security")) return "support_admin";
  return "engager";
}

async function bearerFor(contract: ServedContract, path: string): Promise<string> {
  if (contract.servedBy === "background-service") {
    return system.background.issueBearer("hub-administrator", "user-admin-1", seededGroupsOfRole("hub_administrator"));
  }
  const role = roleFor(path);
  const user = seededUsers().find((candidate) => candidate.roles.includes(role));
  if (!user) throw new Error(`No seeded user holds ${role}.`);
  return system.tokenFor(user.hubUserId);
}

/** The base address of the part that serves a contract, with the contract's own base path (`/bff` for F-008). */
function baseOf(contract: ServedContract, document: Json): string {
  const server = (document.servers as Array<{ url: string; variables?: Record<string, { default: string }> }> | undefined)?.[0];
  // A server address may hold OpenAPI variables, such as F-009's `{port}`; each takes its default. Only the path is used.
  const serverUrl = (server?.url ?? "").replace(/\{(\w+)\}/g, (_, name: string) => server?.variables?.[name]?.default ?? "0");
  const basePath = serverUrl === "" ? "" : new URL(serverUrl).pathname.replace(/\/$/, "");
  return `${system.addresses[contract.servedBy]}${basePath}`;
}

interface Finding { operation: string; status: number; why: string }

async function inventory(): Promise<{ checked: number; findings: Finding[] }> {
  const findings: Finding[] = [];
  let checked = 0;
  for (const contract of SERVED_CONTRACTS) {
    const document = loadContractFile(contract.path);
    for (const { method, path, operation } of operationsOf(document)) {
      const resolved = dereference(contract.path, operation) as Json;
      const pathItem = dereference(contract.path, (document.paths as Record<string, Json>)[path]) as Json;
      const parameters = [...((pathItem.parameters ?? []) as Json[]), ...((resolved.parameters ?? []) as Json[])];
      let filled = path;
      const query = new URLSearchParams();
      for (const parameter of parameters) {
        const value = sampleValue(String(parameter.name), (parameter.schema ?? {}) as Json);
        if (parameter.in === "path") filled = filled.replace(`{${String(parameter.name)}}`, encodeURIComponent(value));
        if (parameter.in === "query" && parameter.required === true) query.set(String(parameter.name), value);
      }
      const url = `${baseOf(contract, document)}${filled}${query.size > 0 ? `?${query}` : ""}`;
      const takesBody = resolved.requestBody !== undefined;
      const headers: Record<string, string> = {
        authorization: `Bearer ${await bearerFor(contract, path)}`, "x-request-id": randomUUID(),
        "idempotency-key": randomUUID(), "if-match": "\"1\"",
        ...(takesBody ? { "content-type": "application/json" } : {}),
      };
      const reply = await call(url, method, headers, takesBody ? "{}" : undefined);
      checked += 1;
      const declared = Object.keys((resolved.responses ?? {}) as Json);
      const name = `${method} ${path} (${String(resolved.operationId)})`;
      const isProblemBody = /json/.test(reply.contentType);
      // F-021's doors answer 501 until their tasks build them; tests/support/commitment-doors.ts lists exactly those, and
      // commitment-door-inventory.test.ts fails if a built door stays listed, so this allowance only shrinks.
      // F-020's one door still to build (finishCaptureFollowUps, T052) is listed the same way in tests/support/ai-capture-doors.ts.
      // F-033's doors answer 501 until their tasks build them; tests/support/migration-doors.ts lists exactly those.
      const operationId = String(resolved.operationId);
      const notBuiltYet = (contract.feature === "F-021" && COMMITMENT_DOORS_NOT_BUILT.includes(operationId))
        || (contract.feature === "F-020" && AI_CAPTURE_DOORS_NOT_BUILT.includes(operationId))
        || (contract.feature === "F-033" && MIGRATION_DOORS_NOT_BUILT.includes(operationId))
        // F-035 doors are built one task at a time in the same way (tests/support/activity-doors.ts; activity-door-inventory.test.ts).
        || (contract.feature === "F-035" && ACTIVITY_DOORS_NOT_BUILT.includes(operationId))
        // F-031's doors the same way (tests/support/data-quality-doors.ts; data-quality-door-inventory.test.ts).
        || (contract.feature === "F-031" && DATA_QUALITY_DOORS_NOT_BUILT.includes(operationId))
        // F-039 doors answer 501 until T036 and T048 (tests/support/f039-doors.ts; f039-door-list.test.ts keeps the list honest).
        || (contract.feature === "F-039" && F039_DOORS_NOT_BUILT.includes(operationId));
      if (reply.status === 501 && notBuiltYet) continue;
      // F-039's four Dynamics doors answer 503 on purpose while OI-01 is open: no data class or Australian location is recorded
      // for SYS-015, so CON-19 is off and refuses (DEC-F039-F042-FAIL-CLOSED). Only those four operations are let through.
      if (reply.status === 503 && contract.feature === "F-039" && F039_DYNAMICS_DOORS_FAIL_CLOSED.includes(operationId)) continue;
      if (reply.status === 501) findings.push({ operation: name, status: 501, why: "not implemented" });
      else if (reply.status === 503) findings.push({ operation: name, status: 503, why: "unavailable with no fault set" });
      else if (reply.status === 404 && !isProblemBody) findings.push({ operation: name, status: 404, why: "no route on a declared path" });
      else if (!declared.includes(String(reply.status)) && !declared.includes("default")) {
        findings.push({ operation: name, status: reply.status, why: `status not declared (${declared.join(", ")})` });
      }
    }
  }
  return { checked, findings };
}

describe("TS-05 door inventory of the started system", () => {
  it("fr_003 every operation of every served contract answers a declared status: 0 unwired", async () => {
    const { checked, findings } = await inventory();
    expect(checked).toBeGreaterThan(0);
    expect(findings.map((finding) => `${finding.operation} → ${finding.status} ${finding.why}`)).toEqual([]);
  }, 120_000);

  it("fr_032 the administration contract is served, so the inventory above calls every F-034 operation (T-APRB-01)", () => {
    const served = SERVED_CONTRACTS.filter((contract) => contract.feature === "F-034").map((contract) => contract.path);
    expect(served).toEqual(["specs/034-administration/contracts/admin-bff.openapi.yaml"]);
  });

  it("fr_028 no F-013 operation creates, changes or archives a record", async () => {
    const records = loadContractFile("specs/013-record-screens-framework/contracts/records-bff.openapi.yaml");
    const changing = operationsOf(records).filter(({ method, path }) => method !== "GET" && !(method === "POST" && path.endsWith("/search")));
    expect(changing.map(({ method, path }) => `${method} ${path}`)).toEqual([]);
    const token = await system.tokenFor(seededUsers().find((user) => user.roles.includes("engager"))!.hubUserId);
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const reply = await call(`${system.addresses.backend}/api/v1/records/issue/${randomUUID()}`, method, { authorization: `Bearer ${token}`, "x-request-id": randomUUID() });
      expect(reply.status, method).toBeGreaterThanOrEqual(400);
    }
  });

  it("nfr_sec_d06 no /api/test/ path answers in the command's system", async () => {
    // A system of its own: the inventory above sends the backend more than its 120 calls a minute from this one client, and
    // the later calls would answer 429 whatever the path is. A fresh system has a fresh rate window, so the 404 below means
    // "no such path" and nothing else. The product's limit is not changed.
    const fresh = await startSystem({ write: () => undefined });
    try {
      const token = await fresh.tokenFor(seededUsers().find((user) => user.roles.includes("engager"))!.hubUserId);
      for (const method of ["GET", "PATCH", "POST"]) {
        const reply = await call(`${fresh.addresses.backend}/api/test/framework/records/issue/${randomUUID()}`, method, { authorization: `Bearer ${token}`, "x-request-id": randomUUID() }, undefined, fresh.certificate);
        expect(reply.status, method).toBe(404);
      }
    } finally {
      await fresh.stop();
    }
  }, 120_000);
});
