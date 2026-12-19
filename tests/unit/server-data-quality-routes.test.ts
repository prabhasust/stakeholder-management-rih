// F-031 T020 (FR-010, FR-021; NFR-SEC-02; threat T-16, T-23): the started backend routes the data quality and digest doors under
// /api/v1/data-quality, /api/v1/digest and /api/v1/me/digest-choice.
// - Each of the contract's 9 operations is routed (a 501 "not built" is fine until its door lands, a missing route is not).
// - With no valid token each is 401.
// - An unknown or repeated query parameter is 400, on every operation; so is a query on one that declares none.
// - An undeclared body property is 400, on both writes with a body; a body on an operation with none is 400.
// - A write body over 2,000 characters is 413 and nothing is read further; no other method or path answers.
// Written first: it fails until T021 adds the route kinds. Synthetic seeded users only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const CONTRACT = "specs/031-data-quality-stewardship-and/contracts/data-quality-bff.openapi.yaml";
const MAX_BODY_CHARACTERS = 2_000;
/** A value each path parameter may take, so a path is one the contract declares. */
const PATH_VALUES: Record<string, string> = { list: "reviews-due", recordType: "person" };

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));
const isRouteMissing = (reply: DoorReply) => reply.status === 404 && !isProblemBody(reply);

interface Declared { method: string; path: string; name: string; takesBody: boolean; takesQuery: boolean }

function declaredOperations(): Declared[] {
  const document = loadContractFile(CONTRACT);
  return operationsOf(document).map(({ method, path, operation }) => {
    const resolved = dereference(CONTRACT, operation) as Json;
    const parameters = (resolved.parameters ?? []) as Array<{ in?: string }>;
    return {
      method,
      path: path.replace(/\{([^}]+)\}/g, (_, name: string) => PATH_VALUES[name] ?? randomUUID()),
      name: String(resolved.operationId),
      takesBody: resolved.requestBody !== undefined,
      takesQuery: parameters.some((parameter) => parameter.in === "query"),
    };
  });
}

const callWith = (token: string, operation: Declared, options: { body?: unknown; query?: string } = {}) =>
  callBackend(system, token, operation.method, `${operation.path}${options.query ?? ""}`, {
    ...(operation.takesBody || options.body !== undefined ? { body: options.body ?? {} } : {}),
    headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"" },
  });

const stewardToken = () => {
  const steward = seededUsers().find((user) => user.roles.includes("data_steward"));
  if (!steward) throw new Error("No seeded data steward.");
  return system.tokenFor(steward.hubUserId);
};

describe("TS-37 the backend routes the data quality and digest doors", () => {
  it("fr_010 the contract has 9 operations, 3 of them writes", () => {
    const operations = declaredOperations();
    expect(operations).toHaveLength(9);
    expect(operations.filter((operation) => operation.method !== "GET")).toHaveLength(3);
  });

  it("fr_010 each operation is routed: none is a missing route", async () => {
    const token = await stewardToken();
    const missing: string[] = [];
    for (const operation of declaredOperations()) {
      if (isRouteMissing(await callWith(token, operation))) missing.push(operation.name);
    }
    expect(missing).toEqual([]);
  }, 120_000);

  it("fr_010 with no valid token every operation is 401", async () => {
    for (const operation of declaredOperations()) {
      expect((await callWith("not-a-token", operation)).status, operation.name).toBe(401);
    }
  });
});

describe("TS-37 queries and bodies that the contract does not declare are 400", () => {
  it("nfr_sec_02 an unknown query parameter is 400 on every operation, and nothing is read", async () => {
    const token = await stewardToken();
    for (const operation of declaredOperations()) {
      const reply = await callWith(token, operation, { query: "?role=se_lead" });
      expect(reply.status, operation.name).toBe(400);
      expect(isProblemBody(reply), operation.name).toBe(true);
    }
  }, 120_000);

  it("nfr_sec_02 a repeated query parameter is 400 on each operation that has one", async () => {
    const token = await stewardToken();
    const withQuery = declaredOperations().filter((operation) => operation.takesQuery);
    expect(withQuery.map((operation) => operation.name).sort()).toEqual(["getDataQualitySummary", "listDataQualityItems"]);
    for (const operation of withQuery) {
      expect((await callWith(token, operation, { query: "?view=mine&view=all" })).status, operation.name).toBe(400);
    }
  });

  it("nfr_sec_02 a property the body does not declare is 400 on both writes with a body, and a body on any other operation is 400", async () => {
    const token = await stewardToken();
    let tried = 0;
    for (const operation of declaredOperations()) {
      const reply = await callWith(token, operation, { body: operation.takesBody ? { steward: randomUUID(), channel: "teams", day: "monday", role: "se_lead" } : { anything: 1 } });
      expect(reply.status, operation.name).toBe(400);
      tried += 1;
    }
    expect(tried).toBe(9);
  }, 120_000);

  it("nfr_sec_02 a write body over 2,000 characters is 413 and names nothing", async () => {
    const token = await stewardToken();
    const tooLong = { steward: "x".repeat(MAX_BODY_CHARACTERS + 1) };
    const writes = declaredOperations().filter((operation) => operation.takesBody);
    expect(writes).toHaveLength(2);
    for (const operation of writes) {
      const reply = await callWith(token, operation, { body: tooLong });
      expect(reply.status, operation.name).toBe(413);
      expect(isProblemBody(reply), operation.name).toBe(true);
    }
  });

  it("nfr_sec_02 a body of exactly 2,000 characters is read, not refused as too large", async () => {
    const token = await stewardToken();
    const assign = declaredOperations().find((operation) => operation.name === "assignSteward")!;
    // `{"steward":"` is 12 characters and `"}` is 2.
    const reply = await callWith(token, assign, { body: { steward: "x".repeat(MAX_BODY_CHARACTERS - 14) } });
    expect(reply.status).not.toBe(413);
  });
});

describe("TS-37 nothing else answers under the three bases", () => {
  it("fr_010 no other method or path is routed", async () => {
    const token = await stewardToken();
    const id = randomUUID();
    const undeclared: Array<[string, string]> = [
      ["DELETE", "/api/v1/data-quality"], ["POST", "/api/v1/data-quality"], ["GET", "/api/v1/data-quality/lists"],
      ["POST", "/api/v1/data-quality/lists/stale"], ["PUT", `/api/v1/data-quality/records/person/${id}`],
      ["GET", `/api/v1/data-quality/records/person/${id}/recertify`], ["PUT", `/api/v1/data-quality/records/person/${id}/recertify`],
      ["POST", `/api/v1/data-quality/records/person/${id}/steward`], ["DELETE", `/api/v1/data-quality/records/person/${id}/steward`],
      ["GET", `/api/v1/data-quality/records/person/${id}/history`], ["POST", "/api/v1/digest"], ["PUT", "/api/v1/digest"],
      ["GET", "/api/v1/digest/send"], ["DELETE", "/api/v1/me/digest-choice"], ["POST", "/api/v1/me/digest-choice"],
      ["GET", "/api/v1/me/digest-choice/other"], ["POST", "/api/v1/digest/notice-inputs"],
    ];
    for (const [method, path] of undeclared) {
      const reply = await callBackend(system, token, method, path);
      expect(isRouteMissing(reply), `${method} ${path} ${reply.status}`).toBe(true);
    }
  }, 120_000);
});
