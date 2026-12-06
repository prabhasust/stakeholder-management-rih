// T070 (TS-ELEV-02b, 02c, 03, 17; TS-RPT-02, 03): the backend-for-frontend against contracts/elevation-api.openapi.yaml.
// Every reply is checked against the contract's own schemas (undeclared properties are refused by them), the caller
// comes only from the token, and nothing that is refused changes the audit tables.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadContractChecks } from "../../mocks/shared/contract-checks";
import { createElevationRoutes, COMPLIANCE_REVIEWER_ROLE, SUPPORT_ADMIN_ROLE } from "../../services/bff/src/api/elevation-routes";
import { createFakePort, createHarness, type Harness, LISTED_ROLE, MAXIMUM_MINUTES, queuedEvents, REQUESTER, settingsFixture } from "../support/elevation-fixtures";
import { createTestAuthenticator } from "../support/test-authenticator";

const contract = loadContractChecks("specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml");

const SUPPORT = "support-token";
const OTHER_SUPPORT = "other-support-token";
const REVIEWER = "reviewer-token";
const NOBODY = "nobody-token";
const authenticator = createTestAuthenticator({
  [SUPPORT]: { directoryId: REQUESTER, roles: [SUPPORT_ADMIN_ROLE] },
  [OTHER_SUPPORT]: { directoryId: "STAFF-UST-SUPPORT-02", roles: [SUPPORT_ADMIN_ROLE] },
  [REVIEWER]: { directoryId: "STAFF-COMPLIANCE-01", roles: [COMPLIANCE_REVIEWER_ROLE] },
  [NOBODY]: { directoryId: "STAFF-ENGAGER-01", roles: [] },
});

/** How long a replayed Idempotency-Key is remembered; the test moves the clock past it. */
const IDEMPOTENCY_WINDOW_SECONDS = 24 * 60 * 60;

const CORRELATION ="7b1f3c52-0a64-4c0e-9d8e-3f2b5a6c7d10";
const VALID_BODY = { role: LISTED_ROLE, reason: "Fix a failed overnight job", minutes: 60 };

let harness: Harness;
let server: Server;
let base: string;
let toolDown = false;
let calls = 0;

async function start(rateLimit = { maxCalls: 1000, windowSeconds: 60 }): Promise<void> {
  const port = createFakePort({
    async createRequest(request, key) {
      if (toolDown) throw { category: "unavailable" };
      return createFakePort().createRequest(request, key);
    },
  });
  const routes = createElevationRoutes({
    ...harness.deps,
    authenticator,
    port,
    settings: { ...settingsFixture, elevationRetentionYears: 7 },
    rateLimit,
    idempotencyWindowSeconds: IDEMPOTENCY_WINDOW_SECONDS,
  });
  server = createServer((request, response) => {
    calls += 1;
    routes(request, response).then((handled) => {
      if (!handled) {
        response.statusCode = 404;
        response.end();
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

beforeEach(() => {
  harness = createHarness();
  toolDown = false;
  calls = 0;
});
afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
});

interface Sent {
  /** The credential the caller presents; the test authenticator knows what each one means. */
  as?: string;
  body?: unknown;
  rawBody?: string;
  key?: string | null;
  correlation?: string;
}

async function call(method: string, path: string, sent: Sent = {}) {
  const headers: Record<string, string> = { "x-correlation-id": sent.correlation ?? CORRELATION };
  if (sent.as) headers.authorization = `Bearer ${sent.as}`;
  if (method === "POST" && sent.key !== null) headers["idempotency-key"] = sent.key ?? `key-${Math.random().toString(16).slice(2, 12)}`;
  const body = sent.rawBody ?? (sent.body === undefined ? undefined : JSON.stringify(sent.body));
  if (body !== undefined) headers["content-type"] = "application/json";
  const response = await fetch(`${base}${path}`, { method, headers, body });
  const text = await response.text();
  return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : undefined };
}

const submit = (sent: Sent = {}) => call("POST", "/v1/elevation-requests", { as: SUPPORT, body: VALID_BODY, ...sent });

/** Every reply must be one of the contract's two shapes. */
function expectContractShape(reply: { status: number; body: unknown }): void {
  const schema = reply.status < 400 ? undefined : "Problem";
  if (schema) expect(contract.refusalOfSchema(schema, reply.body)).toBeUndefined();
}

const auditRows = async () => ({
  requests: await harness.deps.store.listRequests(),
  events: (await queuedEvents(harness.outbox)).map((entry) => entry.event.detail),
});

describe("who is calling (US1-2, BE-08, BE-09)", () => {
  beforeEach(() => start());

  it.each([
    ["no token", undefined],
    ["a token that is not accepted", "forged"],
  ])("%s is 401 and changes nothing", async (_name, credential) => {
    const reply = await submit({ as: credential });
    expect(reply.status).toBe(401);
    expectContractShape(reply);
    expect((await auditRows()).requests).toEqual([]);
  });

  it("the requester is the token's directory id, and a body naming a user is refused whole", async () => {
    const created = await submit();
    expect(created.status).toBe(201);
    expect(contract.refusalOfSchema("ElevationRequestView", created.body)).toBeUndefined();
    expect(created.body).toMatchObject({ requesterId: REQUESTER, outcome: "awaiting_approval" });
    expect((await harness.deps.store.listRequests()).map((request) => request.requesterId)).toEqual([REQUESTER]);

    const withUser = await submit({ body: { ...VALID_BODY, user: "STAFF-UST-SUPPORT-02" } });
    expect(withUser.status).toBe(400);
    expectContractShape(withUser);
    expect(await harness.deps.store.listRequests()).toHaveLength(1);
  });

  it("a caller without the support administrator role is 403 and one access.denied event carries the door and the request id", async () => {
    const reply = await submit({ as: NOBODY });
    expect(reply.status).toBe(403);
    expectContractShape(reply);
    expect(reply.body.correlationId).toBe(CORRELATION);
    expect((await auditRows()).requests).toEqual([]);

    const [entry] = await queuedEvents(harness.outbox);
    expect(entry.event).toMatchObject({ type: "access.denied", result: "denied", user: "STAFF-ENGAGER-01", detail: `door=bff;requestId=${CORRELATION}` });
    expect(await queuedEvents(harness.outbox)).toHaveLength(1);
  });
});

describe("what a submission may carry (US1-3, T-BFF-04)", () => {
  beforeEach(() => start());

  it("a body over 4 KB is 413 and nothing is read or recorded", async () => {
    const reply = await submit({ rawBody: JSON.stringify({ ...VALID_BODY, reason: "x".repeat(5000) }) });
    expect(reply.status).toBe(413);
    expectContractShape(reply);
    expect((await auditRows()).requests).toEqual([]);
  });

  it.each([
    ["role", { reason: "Fix a failed job", minutes: 60 }],
    ["reason", { role: LISTED_ROLE, minutes: 60 }],
    ["minutes", { role: LISTED_ROLE, reason: "Fix a failed job" }],
  ])("a missing %s is 400, names the item and records nothing", async (item, body) => {
    const reply = await submit({ body });
    expect(reply.status).toBe(400);
    expectContractShape(reply);
    expect(reply.body.missingField).toBe(item);
    expect((await auditRows()).requests).toEqual([]);
  });

  it("the same Idempotency-Key with a different body is 409 with a problem detail, and records nothing new", async () => {
    const first = await submit({ key: "the-same-key-0002" });
    const second = await submit({ key: "the-same-key-0002", body: { ...VALID_BODY, minutes: VALID_BODY.minutes + 1 } });

    expect(second.status).toBe(409);
    expectContractShape(second);
    expect(second.body).toMatchObject({ type: "urn:srih:problem:idempotency_key_reused", correlationId: CORRELATION });
    expect(first.status).toBe(201);
    expect(await harness.deps.store.listRequests()).toHaveLength(1);
    // The first answer still stands for the first body.
    expect((await submit({ key: "the-same-key-0002" })).body.requestId).toBe(first.body.requestId);
  });

  it("a key is forgotten after its window: the same key with a different body is then a new request", async () => {
    await submit({ key: "the-same-key-0003" });
    harness.clock.advanceMinutes(IDEMPOTENCY_WINDOW_SECONDS / 60 + 1);

    const later = await submit({ key: "the-same-key-0003", body: { ...VALID_BODY, minutes: VALID_BODY.minutes + 1 } });

    expect(later.status).toBe(201);
    expect(await harness.deps.store.listRequests()).toHaveLength(2);
  });

  it("a body that is not JSON is 400", async () => {
    const reply = await submit({ rawBody: "{not json" });
    expect(reply.status).toBe(400);
    expectContractShape(reply);
  });

  it("a call with no Idempotency-Key is 400", async () => {
    expect((await submit({ key: null })).status).toBe(400);
    expect((await auditRows()).requests).toEqual([]);
  });

  it("a role not on the list is 422, recorded as refused at submission", async () => {
    const reply = await submit({ body: { ...VALID_BODY, role: "not-on-the-list" } });
    expect(reply.status).toBe(422);
    expectContractShape(reply);
    expect(reply.body.refusalCode).toBe("role_not_on_list");
    expect((await auditRows()).requests).toHaveLength(1);
  });

  it("over the maximum is 422 and states the maximum", async () => {
    const reply = await submit({ body: { ...VALID_BODY, minutes: MAXIMUM_MINUTES + 1 } });
    expect(reply.status).toBe(422);
    expect(reply.body).toMatchObject({ refusalCode: "over_maximum", maximumMinutes: MAXIMUM_MINUTES });
  });

  it("when the tool cannot be reached it is 503, recorded as refused, with no access", async () => {
    toolDown = true;
    const reply = await submit();
    expect(reply.status).toBe(503);
    expectContractShape(reply);
    const [request] = await harness.deps.store.listRequests();
    const view = await call("GET", `/v1/elevation-requests/${request.requestId}`, { as: SUPPORT });
    expect(view.body).toMatchObject({ outcome: "refused_at_submission", refusalCode: "tool_unavailable" });
  });

  it("repeating the same Idempotency-Key makes one request, not two", async () => {
    const first = await submit({ key: "the-same-key-0001" });
    const second = await submit({ key: "the-same-key-0001" });
    expect(second.status).toBe(201);
    expect(second.body.requestId).toBe(first.body.requestId);
    expect(await harness.deps.store.listRequests()).toHaveLength(1);
  });
});

describe("reading one request (US1-17)", () => {
  beforeEach(() => start());

  it("the requester and a compliance reviewer can read it; another person gets 404 with no hint", async () => {
    const { requestId } = (await submit()).body;
    const path = `/v1/elevation-requests/${requestId}`;

    const own = await call("GET", path, { as: SUPPORT });
    expect(own.status).toBe(200);
    expect(contract.refusalOfSchema("ElevationRequestView", own.body)).toBeUndefined();
    expect((await call("GET", path, { as: REVIEWER })).status).toBe(200);

    const other = await call("GET", path, { as: OTHER_SUPPORT });
    const missing = await call("GET", "/v1/elevation-requests/00000000-0000-4000-8000-ffffffffffff", { as: OTHER_SUPPORT });
    expect(other.status).toBe(404);
    expect({ ...other.body, correlationId: "" }).toEqual({ ...missing.body, correlationId: "" });
  });

  it("reading another caller's request is logged as access.denied with the door and the request id; the reply stays 404 (FR-010)", async () => {
    const { requestId } = (await submit()).body;
    const before = (await queuedEvents(harness.outbox)).length;

    const other = await call("GET", `/v1/elevation-requests/${requestId}`, { as: OTHER_SUPPORT });
    expect(other.status).toBe(404);

    const added = (await queuedEvents(harness.outbox)).slice(before).map((entry) => entry.event);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ type: "access.denied", result: "denied", user: "STAFF-UST-SUPPORT-02", record: { id: requestId }, detail: `door=bff;requestId=${CORRELATION}` });
  });

  it("reading a request that does not exist logs no refusal: there was nothing to refuse", async () => {
    const before = (await queuedEvents(harness.outbox)).length;
    await call("GET", "/v1/elevation-requests/00000000-0000-4000-8000-ffffffffffff", { as: OTHER_SUPPORT });
    expect(await queuedEvents(harness.outbox)).toHaveLength(before);
  });

  it("a requestId that is not a UUID is 400", async () => {
    const reply = await call("GET", "/v1/elevation-requests/not-a-uuid", { as: SUPPORT });
    expect(reply.status).toBe(400);
    expectContractShape(reply);
  });

  it.each(["PUT", "PATCH", "DELETE"])("%s is 405 with Allow: GET, is logged, and the audit tables are unchanged", async (method) => {
    const { requestId } = (await submit()).body;
    const before = await auditRows();
    const reply = await call(method, `/v1/elevation-requests/${requestId}`, { as: SUPPORT, body: method === "DELETE" ? undefined : { reason: "rewritten" } });

    expect(reply.status).toBe(405);
    expect(reply.headers.get("allow")).toBe("GET");
    expectContractShape(reply);
    const after = await auditRows();
    expect(after.requests).toEqual(before.requests);
    expect(after.events).toEqual([...before.events, `action=modify_elevation_record;door=bff;requestId=${CORRELATION}`]);
    expect(await harness.deps.store.readRequest(requestId)).toMatchObject({ reason: VALID_BODY.reason });
  });
});

describe("ending early (US1-10)", () => {
  beforeEach(() => start());

  it("a request that is not active is 409; someone else's, or none, is 404; a bad id is 400", async () => {
    const { requestId } = (await submit()).body;
    const end = (id: string, credential = SUPPORT) => call("POST", `/v1/elevation-requests/${id}/end`, { as: credential });

    const notActive = await end(requestId);
    expect(notActive.status).toBe(409);
    expectContractShape(notActive);
    expect((await end(requestId, OTHER_SUPPORT)).status).toBe(404);
    expect((await end("00000000-0000-4000-8000-ffffffffffff")).status).toBe(404);
    expect((await end("nope")).status).toBe(400);
  });

  it("ending another caller's elevation is logged as access.denied with the door and the request id; the reply stays 404 (FR-010)", async () => {
    const { requestId } = (await submit()).body;
    const before = (await queuedEvents(harness.outbox)).length;

    const reply = await call("POST", `/v1/elevation-requests/${requestId}/end`, { as: OTHER_SUPPORT });
    expect(reply.status).toBe(404);

    const added = (await queuedEvents(harness.outbox)).slice(before).map((entry) => entry.event);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ type: "access.denied", result: "denied", user: "STAFF-UST-SUPPORT-02", record: { id: requestId }, detail: `door=bff;requestId=${CORRELATION}` });
  });
});

describe("the access report (TS-RPT-02, 03)", () => {
  beforeEach(() => start());
  const period = "from=2026-01-01T00:00:00.000Z&to=2027-01-01T00:00:00.000Z";

  it("a compliance reviewer gets every request in the period", async () => {
    await submit();
    await submit({ body: { ...VALID_BODY, role: "not-on-the-list" } });
    const reply = await call("GET", `/v1/security/access-report?${period}`, { as: REVIEWER });

    expect(reply.status).toBe(200);
    expect(reply.body.entries).toHaveLength(2);
    for (const entry of reply.body.entries) expect(contract.refusalOfSchema("ElevationRequestView", entry)).toBeUndefined();
    expect(Object.keys(reply.body).sort()).toEqual(["entries", "from", "to"]);
  });

  it("anyone else is 403 and the refusal is logged", async () => {
    for (const credential of [SUPPORT, NOBODY]) {
      const reply = await call("GET", `/v1/security/access-report?${period}`, { as: credential });
      expect(reply.status).toBe(403);
      expectContractShape(reply);
    }
    const events = (await queuedEvents(harness.outbox)).map((entry) => entry.event);
    expect(events).toHaveLength(2);
    expect(events.every((event) => event.type === "access.denied" && event.detail === `door=bff;requestId=${CORRELATION}`)).toBe(true);
  });

  it.each([
    ["from after to", "from=2027-01-01T00:00:00.000Z&to=2026-01-01T00:00:00.000Z"],
    ["a period before the retention period", "from=2010-01-01T00:00:00.000Z&to=2027-01-01T00:00:00.000Z"],
    ["a missing to", "from=2026-01-01T00:00:00.000Z"],
    ["a page size over 200", `${"from=2026-01-01T00:00:00.000Z&to=2027-01-01T00:00:00.000Z"}&pageSize=201`],
    ["a query value the contract does not declare", `${"from=2026-01-01T00:00:00.000Z&to=2027-01-01T00:00:00.000Z"}&user=x`],
  ])("%s is 400", async (_name, query) => {
    const reply = await call("GET", `/v1/security/access-report?${query}`, { as: REVIEWER });
    expect(reply.status).toBe(400);
    expectContractShape(reply);
  });
});

describe("the rate limit per caller (T-BFF-05)", () => {
  it("is 429 with Retry-After past the limit, for that caller only, and again allowed after the window", async () => {
    await start({ maxCalls: 3, windowSeconds: 60 });
    for (let count = 0; count < 3; count += 1) expect((await call("GET", "/v1/elevation-requests/00000000-0000-4000-8000-ffffffffffff", { as: SUPPORT })).status).toBe(404);

    const limited = await call("GET", "/v1/elevation-requests/00000000-0000-4000-8000-ffffffffffff", { as: SUPPORT });
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);
    expect(limited.body.retryAfterSeconds).toBe(Number(limited.headers.get("retry-after")));
    expectContractShape(limited);

    expect((await call("GET", "/v1/elevation-requests/00000000-0000-4000-8000-ffffffffffff", { as: OTHER_SUPPORT })).status).toBe(404);
    harness.clock.advanceMinutes(2);
    expect((await call("GET", "/v1/elevation-requests/00000000-0000-4000-8000-ffffffffffff", { as: SUPPORT })).status).toBe(404);
  });
});

describe("a path that is not one of these", () => {
  it("is left for the rest of the backend-for-frontend", async () => {
    await start();
    expect((await call("GET", "/v1/something-else", { as: SUPPORT })).status).toBe(404);
    expect(calls).toBe(1);
  });
});
