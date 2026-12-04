// T012 (TS-37; FR-003, DEC-F013-03): F-008's elevation routes on the started backend, at their contract's own base
// `/bff/v1/…`, behind the same request steps as `/api/*`: no token is 401, an invalid request id is 400, a flood is
// 429 with Retry-After, and a declared operation answers as its contract says.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { validateResponse } from "../support/contract-validator";

const CONTRACT = "specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml";
let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const tokenOfRole = (role: string) => system.tokenFor(seededUsers().find((user) => user.roles.includes(role))!.hubUserId);
const get = (path: string, headers: Record<string, string> = {}) =>
  sendRequest(system.certificate, `${system.addresses.backend}/bff${path}`, { headers: { "x-request-id": randomUUID(), ...headers } });

describe("TS-37 F-008's elevation routes on the started backend", () => {
  it("fr_003 a call with no token is refused 401", async () => {
    const reply = await get("/v1/security/access-report?from=2026-12-01T00:00:00Z&to=2026-12-02T00:00:00Z");
    expect(reply.status).toBe(401);
  });

  it("fr_003 an elevation request id that is not an identifier is refused 400", async () => {
    const reply = await get("/v1/elevation-requests/not-a-request-id", { authorization: `Bearer ${await tokenOfRole("support_admin")}` });
    expect(reply.status).toBe(400);
  });

  it("fr_003 the access report answers its contract for a compliance reviewer", async () => {
    const now = new Date();
    const from = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const reply = await get(`/v1/security/access-report?from=${encodeURIComponent(from)}&to=${encodeURIComponent(now.toISOString())}`, {
      authorization: `Bearer ${await tokenOfRole("compliance_reviewer")}`,
    });
    expect(reply.status).toBe(200);
    expect(validateResponse(CONTRACT, "/v1/security/access-report", "GET", 200, reply.json())).toEqual([]);
  });

  it("fr_003 a flood of calls is refused 429 with Retry-After and no report", async () => {
    const authorization = `Bearer ${await tokenOfRole("support_admin")}`;
    const replies = await Promise.all(Array.from({ length: 130 }, () => get(`/v1/elevation-requests/${randomUUID()}`, { authorization })));
    const throttled = replies.filter((reply) => reply.status === 429);
    expect(throttled.length).toBeGreaterThan(0);
    for (const reply of throttled) {
      expect(Number(reply.headers["retry-after"])).toBeGreaterThanOrEqual(1);
      expect(Number(reply.headers["retry-after"])).toBeLessThanOrEqual(60);
      expect(reply.text).not.toContain("elevationRequestId");
    }
  }, 60_000);
});
