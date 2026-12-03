// The privileged access mock (SYS-012) against its contract file.
// T065 (TS-MOCK-01, TS-PAM-02 to 05): each operation answers as declared; the mock refuses each bad approval and logs
// the attempt; the support group follows approval and end; the three fault modes behave as specified; both lists take
// and return a cursor the mock issued.
// Contract: specs/008-audit-labels-security-monitoring/contracts/privileged-access-mock.openapi.yaml
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { mountPrivilegedAccessMock } from "../../mocks/sys-012-privileged-access";
import { validateResponse, validateSchema } from "../support/contract-validator";
import { startRun, setFault, type ConformanceRun } from "../support/conformance-harness";
import { targetFacts } from "../support/conformance-targets";
import { createFakeClock, type FakeClock } from "../support/fake-clock";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

const CONTRACT = "specs/008-audit-labels-security-monitoring/contracts/privileged-access-mock.openapi.yaml";
const facts = targetFacts["privileged-access"];

const REQUESTER = "STAFF-UST-SUPPORT-01";
const SUPPORT_MEMBER = "STAFF-UST-SUPPORT-02";
const APPROVER = "STAFF-APPROVER-01";
const APPROVER_IN_BOTH = "STAFF-APPROVER-02";
const OUTSIDER = "STAFF-ENGAGER-01";
const GROUPS = {
  approverGroupId: "placeholder-elevation-approvers",
  approverMembers: [APPROVER, APPROVER_IN_BOTH],
  supportGroupId: "placeholder-ust-support",
  supportMembers: [REQUESTER, SUPPORT_MEMBER, APPROVER_IN_BOTH],
};

let server: RunningMockServer;
let clock: FakeClock;
let run: ConformanceRun;

beforeAll(async () => {
  clock = createFakeClock(new Date("2026-12-01T09:00:00.000Z"));
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  // The scenario runs on the fake clock; the run's credential stays on real time, so it does not expire at minute 60.
  mountPrivilegedAccessMock(backendRouter, manager, { clock });
  server = await startMockServer({ backendRouter, manager });
});
afterAll(async () => {
  await server.stop();
});

/** Each test gets its own run, with the groups set up and a clock that has been put back to the start. */
beforeEach(async () => {
  clock.advanceMinutes((new Date("2026-12-01T09:00:00.000Z").getTime() - clock.now().getTime()) / 60_000);
  run = await startRun(facts, server.baseUrl);
  expect((await call("PUT", "/pam/groups", { body: GROUPS })).status).toBe(204);
});

interface Reply {
  status: number;
  // Every part of a reply a test reads; the contract check, not this type, says what a reply really holds.
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  retryAfter: string | null;
  contentType: string | null;
}

async function call(method: string, path: string, options: { body?: unknown; bearer?: string; key?: string; run?: ConformanceRun } = {}): Promise<Reply> {
  const target = options.run ?? run;
  const headers: Record<string, string> = { authorization: `Bearer ${options.bearer ?? target.bearer}` };
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.key) headers["idempotency-key"] = options.key;
  const response = await fetch(`${target.runAddress}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? JSON.parse(text) : undefined,
    retryAfter: response.headers.get("retry-after"),
    contentType: response.headers.get("content-type"),
  };
}

/** Differences between a reply and the contract's declared response for this operation. */
function differences(path: string, method: string, reply: Reply): string[] {
  const mediaType = reply.contentType?.startsWith("application/problem+json") ? "application/problem+json" : "application/json";
  return validateResponse(CONTRACT, path, method, reply.status, reply.body, mediaType);
}

const newRequest = (overrides: Record<string, unknown> = {}) => ({ user: REQUESTER, role: "placeholder-support-role-a", reason: "Synthetic reason", minutes: 60, ...overrides });

let keyCounter = 0;
async function create(overrides: Record<string, unknown> = {}): Promise<string> {
  keyCounter += 1;
  const reply = await call("POST", "/pam/requests", { body: newRequest(overrides), key: `request-key-${keyCounter}-${Date.now()}` });
  expect(reply.status).toBe(201);
  return reply.body.id as string;
}

const approve = (id: string, approverId: string) => call("POST", `/pam/requests/${id}/approve`, { body: { approverId } });
const read = (id: string) => call("GET", `/pam/requests/${id}`);
const status = async () => (await call("GET", "/pam/status")).body;

describe("create and read (TS-MOCK-01)", () => {
  it("creates a request awaiting approval and reads it back, as the contract declares", async () => {
    const created = await call("POST", "/pam/requests", { body: newRequest(), key: "hub-request-0001" });
    expect(created.status).toBe(201);
    expect(differences("/pam/requests", "post", created)).toEqual([]);
    expect(created.body).toMatchObject({ user: REQUESTER, minutes: 60, state: "awaiting_approval", removal: "not_due" });

    const fetched = await read(created.body.id);
    expect(fetched.status).toBe(200);
    expect(differences("/pam/requests/{id}", "get", fetched)).toEqual([]);
    expect(fetched.body).toEqual(created.body);
  });

  it("never returns the reason", async () => {
    const id = await create({ reason: "A reason that stays in the hub and the tool" });
    expect(JSON.stringify((await read(id)).body)).not.toContain("A reason");
  });

  it("stores one request for one idempotency key", async () => {
    const first = await call("POST", "/pam/requests", { body: newRequest(), key: "hub-request-0002" });
    const again = await call("POST", "/pam/requests", { body: newRequest(), key: "hub-request-0002" });
    expect(again.body.id).toBe(first.body.id);
    const listed = await call("GET", "/pam/requests");
    expect(listed.body.requests).toHaveLength(1);
  });

  it.each([
    ["an undeclared field", { ...newRequest(), approver: "x" }],
    ["minutes that are not a number", newRequest({ minutes: "sixty" })],
    ["zero minutes", newRequest({ minutes: 0 })],
    ["a missing role", { user: REQUESTER, reason: "r", minutes: 60 }],
    ["a user that is an email address", newRequest({ user: "someone@example.test" })],
  ])("refuses %s with 400 and stores nothing", async (_name, body) => {
    const reply = await call("POST", "/pam/requests", { body });
    expect(reply.status).toBe(400);
    expect(differences("/pam/requests", "post", reply)).toEqual([]);
    expect((await call("GET", "/pam/requests")).body.requests).toEqual([]);
  });

  it("answers 404 for a request it does not hold", async () => {
    const reply = await read("pam-unknown");
    expect(reply.status).toBe(404);
    expect(differences("/pam/requests/{id}", "get", reply)).toEqual([]);
  });

  it("refuses a token that is not this run's mock token with 401 in the contract's format", async () => {
    const reply = await call("GET", "/pam/requests", { bearer: "eyJhbGciOiJSUzI1NiJ9.real-looking.token" });
    expect(reply.status).toBe(401);
    expect(differences("/pam/requests", "get", reply)).toEqual([]);
  });
});

describe("approval, the support group and the end (TS-PAM-02 to 04, FR-006)", () => {
  it("a client approver approves: the request is approved, the tool's clock is kept and the requester joins the support group", async () => {
    const id = await create();
    clock.advanceMinutes(10);
    const reply = await approve(id, APPROVER);

    expect(reply.status).toBe(200);
    expect(differences("/pam/requests/{id}/approve", "post", reply)).toEqual([]);
    expect(reply.body).toMatchObject({ state: "approved", approverId: APPROVER, decidedAt: "2026-12-01T09:10:00.000Z", removal: "not_due" });
    expect(reply.body.approverGroups).toContain(GROUPS.approverGroupId);
    expect((await status()).supportGroupMembersNow).toContain(REQUESTER);
  });

  it.each([
    ["a support group member", SUPPORT_MEMBER, "approver_in_support_group"],
    ["a member of both groups", APPROVER_IN_BOTH, "approver_in_support_group"],
    ["the requester", REQUESTER, "approver_is_requester"],
    ["someone outside the approver group", OUTSIDER, "approver_not_in_approver_group"],
  ])("refuses %s, leaves the request unapproved and logs the attempt with an attemptId", async (_name, approverId, refusal) => {
    const id = await create();
    const reply = await approve(id, approverId);

    expect(reply.status).toBe(403);
    expect(reply.body.type).toBe(refusal);
    expect(differences("/pam/requests/{id}/approve", "post", reply)).toEqual([]);
    expect((await read(id)).body.state).toBe("awaiting_approval");

    const attempts = (await status()).approvalAttempts;
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ requestId: id, approverId, accepted: false, refusal });
    expect(attempts[0].attemptId).toMatch(/^[A-Za-z0-9-]{1,64}$/);
    // A refused approval gives the requester nothing: no one has joined the support group.
    expect((await status()).supportGroupMembersNow).toEqual([]);
  });

  it("refuses an approval at minute 60 and at minute 61, when the 60 minute request has lapsed (US1-15)", async () => {
    for (const minute of [60, 61]) {
      const id = await create();
      clock.advanceMinutes(minute);
      const reply = await approve(id, APPROVER);
      expect(reply.status, `minute ${minute}`).toBe(403);
      expect(reply.body.type).toBe("approval_after_lapse");
      clock.advanceMinutes(-minute);
    }
  });

  it("accepts an approval at minute 50 and the elevation then ends at minute 110, removing the requester from the group", async () => {
    const id = await create();
    clock.advanceMinutes(50);
    expect((await approve(id, APPROVER)).status).toBe(200);

    clock.advanceMinutes(59);
    expect((await read(id)).body.state).toBe("approved");
    clock.advanceMinutes(1);
    const ended = await read(id);
    expect(ended.body).toMatchObject({ state: "ended", removal: "done" });
    expect((await status()).supportGroupMembersNow).not.toContain(REQUESTER);
  });

  it("a request nobody approves lapses at minute M", async () => {
    const id = await create();
    clock.advanceMinutes(59);
    expect((await read(id)).body.state).toBe("awaiting_approval");
    clock.advanceMinutes(1);
    expect((await read(id)).body.state).toBe("lapsed");
  });

  it("a client approver refuses: the request is denied; someone who is not an approver cannot deny", async () => {
    const id = await create();
    const notAllowed = await call("POST", `/pam/requests/${id}/deny`, { body: { approverId: OUTSIDER } });
    expect(notAllowed.status).toBe(403);
    expect(differences("/pam/requests/{id}/deny", "post", notAllowed)).toEqual([]);

    const denied = await call("POST", `/pam/requests/${id}/deny`, { body: { approverId: APPROVER } });
    expect(denied.status).toBe(200);
    expect(differences("/pam/requests/{id}/deny", "post", denied)).toEqual([]);
    expect(denied.body).toMatchObject({ state: "denied", approverId: APPROVER });
    // A denial gives the requester nothing either.
    expect((await status()).supportGroupMembersNow).toEqual([]);
  });

  it("ends an active elevation early and removes the requester; ending one that is not active is 409", async () => {
    const id = await create();
    expect((await call("POST", `/pam/requests/${id}/end`)).status).toBe(409);

    await approve(id, APPROVER);
    clock.advanceMinutes(5);
    const ended = await call("POST", `/pam/requests/${id}/end`);
    expect(ended.status).toBe(200);
    expect(differences("/pam/requests/{id}/end", "post", ended)).toEqual([]);
    expect(ended.body).toMatchObject({ state: "ended", removal: "done" });
    expect((await status()).supportGroupMembersNow).not.toContain(REQUESTER);
    expect((await call("POST", `/pam/requests/${id}/end`)).status).toBe(409);
    expect((await call("POST", "/pam/requests/pam-unknown/end")).status).toBe(404);
  });

  it("answers 409 to a second approval of an approved request", async () => {
    const id = await create();
    await approve(id, APPROVER);
    expect((await approve(id, APPROVER)).status).toBe(409);
  });
});

describe("the three fault modes of this mock (FR-030, TS-PAM-05)", () => {
  const setPamFault = (mode: string) => call("PUT", "/pam/fault", { body: { mode } });

  it("approval_never_arrives: an approval is acknowledged but never takes effect, and the request lapses", async () => {
    expect((await setPamFault("approval_never_arrives")).status).toBe(204);
    const id = await create();
    const reply = await approve(id, APPROVER);
    expect(reply.status).toBe(200);
    expect(reply.body.state).toBe("awaiting_approval");
    clock.advanceMinutes(60);
    expect((await read(id)).body.state).toBe("lapsed");
  });

  it("removal_fails: the elevation ends, removal is failed and the requester stays in the group", async () => {
    await setPamFault("removal_fails");
    const id = await create();
    await approve(id, APPROVER);
    clock.advanceMinutes(60);
    expect((await read(id)).body).toMatchObject({ state: "ended", removal: "failed" });
    expect((await status()).supportGroupMembersNow).toContain(REQUESTER);
  });

  it("removal_fails also applies to an early end", async () => {
    await setPamFault("removal_fails");
    const id = await create();
    await approve(id, APPROVER);
    const ended = await call("POST", `/pam/requests/${id}/end`);
    expect(ended.body).toMatchObject({ state: "ended", removal: "failed" });
  });

  it("approval_check_off: the mock lets through a support member, an outsider and a late approval, and logs none as refused", async () => {
    await setPamFault("approval_check_off");
    const bySupport = await create();
    const byOutsider = await create();
    const late = await create();

    expect((await approve(bySupport, SUPPORT_MEMBER)).body.state).toBe("approved");
    expect((await approve(byOutsider, OUTSIDER)).body.state).toBe("approved");
    clock.advanceMinutes(61);
    const lateReply = await approve(late, APPROVER);
    expect(lateReply.status).toBe(200);
    expect(lateReply.body.state).toBe("approved");
    expect((await status()).approvalAttempts.every((attempt: { accepted: boolean }) => attempt.accepted)).toBe(true);
  });

  it("refuses a mode it does not know", async () => {
    expect((await setPamFault("approval_sometimes")).status).toBe(400);
  });
});

describe("the lists take and return a cursor the mock issued (D-CUR, TS-CUR-01, 02)", () => {
  it("lists every request on the first read and then only what changed after the cursor", async () => {
    const first = await create();
    const firstRead = await call("GET", "/pam/requests");
    expect(differences("/pam/requests", "get", firstRead)).toEqual([]);
    expect(firstRead.body.requests.map((item: { id: string }) => item.id)).toEqual([first]);

    const nothingNew = await call("GET", `/pam/requests?cursor=${firstRead.body.cursor}`);
    expect(nothingNew.body.requests).toEqual([]);

    const second = await create();
    await approve(first, APPROVER);
    const changes = await call("GET", `/pam/requests?cursor=${firstRead.body.cursor}`);
    expect(changes.body.requests.map((item: { id: string }) => item.id).sort()).toEqual([first, second].sort());
    expect(changes.body.requests.find((item: { id: string }) => item.id === first).state).toBe("approved");
  });

  it("pages with nextPageToken and a page size", async () => {
    for (let index = 0; index < 5; index += 1) await create();
    const page1 = await call("GET", "/pam/requests?pageSize=2");
    expect(page1.body.requests).toHaveLength(2);
    expect(page1.body.nextPageToken).toBeDefined();
    const continuedFrom = (page: { body: { "nextPageToken": string } }) => `/pam/requests?${new URLSearchParams({ pageSize: "2", "pageToken": page.body.nextPageToken })}`;
    const page2 = await call("GET", continuedFrom(page1));
    const page3 = await call("GET", continuedFrom(page2));
    expect(page3.body.nextPageToken).toBeUndefined();
    const all = [...page1.body.requests, ...page2.body.requests, ...page3.body.requests].map((item: { id: string }) => item.id);
    expect(new Set(all).size).toBe(5);
  });

  it("lists only refused attempts, each once, with the contract's fields", async () => {
    const id = await create();
    await approve(id, SUPPORT_MEMBER);
    await approve(id, OUTSIDER);
    await approve(id, APPROVER);

    const attempts = await call("GET", "/pam/approval-attempts");
    expect(attempts.status).toBe(200);
    expect(differences("/pam/approval-attempts", "get", attempts)).toEqual([]);
    expect(attempts.body.attempts.map((attempt: { approverId: string }) => attempt.approverId)).toEqual([SUPPORT_MEMBER, OUTSIDER]);
    expect(attempts.body.attempts.every((attempt: { accepted: boolean }) => attempt.accepted === false)).toBe(true);
  });

  it("lists an attempt stamped earlier than the last read but recorded after it, because the cursor follows the order recorded", async () => {
    const id = await create();
    clock.advanceMinutes(10);
    await approve(id, SUPPORT_MEMBER);
    const firstRead = await call("GET", "/pam/approval-attempts");
    expect(firstRead.body.attempts).toHaveLength(1);

    clock.advanceMinutes(-5); // the tool's clock stamps this one earlier than the first
    await approve(id, OUTSIDER);
    const next = await call("GET", `/pam/approval-attempts?cursor=${firstRead.body.cursor}`);
    expect(next.body.attempts).toHaveLength(1);
    expect(next.body.attempts[0].approverId).toBe(OUTSIDER);
    expect(Date.parse(next.body.attempts[0].at)).toBeLessThan(Date.parse(firstRead.body.attempts[0].at));
  });

  it.each(["/pam/requests", "/pam/approval-attempts"])("answers 400 to a cursor it did not issue on %s", async (path) => {
    const reply = await call("GET", `${path}?cursor=not-issued-by-the-mock`);
    expect(reply.status).toBe(400);
    expect(differences(path, "get", reply)).toEqual([]);
  });

  it.each(["/pam/requests", "/pam/approval-attempts"])("answers 400 to a cursor issued before a reset on %s", async (path) => {
    await create();
    const before = await call("GET", path);
    expect((await call("POST", "/pam/reset")).status).toBe(204);
    expect((await call("GET", `${path}?cursor=${before.body.cursor}`)).status).toBe(400);
    // After the reset the first read, with no cursor, works and issues a cursor of the new generation.
    const afterReset = await call("GET", path);
    expect(afterReset.status).toBe(200);
    expect((await call("GET", `${path}?cursor=${afterReset.body.cursor}`)).status).toBe(200);
  });

  it("refuses a cursor value that is not in the contract's pattern", async () => {
    expect((await call("GET", "/pam/requests?cursor=has%20space")).status).toBe(400);
  });
});

describe("faults the five common modes cause (SIM-MCK-05)", () => {
  const faulted = (mode: Parameters<typeof setFault>[2]) => setFault(server.baseUrl, run, mode);

  it("down answers 503 on the hub's operations and leaves the test controls working", async () => {
    const id = await create();
    await faulted("down");
    for (const [method, path] of [["POST", "/pam/requests"], ["GET", `/pam/requests/${id}`], ["GET", "/pam/requests"], ["GET", "/pam/approval-attempts"], ["POST", `/pam/requests/${id}/end`]]) {
      const reply = await call(method, path, { body: method === "POST" && path === "/pam/requests" ? newRequest() : undefined });
      expect(reply.status, `${method} ${path}`).toBe(503);
      expect(differences(path.replace(id, "{id}"), method.toLowerCase(), reply), path).toEqual([]);
    }
    expect((await call("GET", "/pam/status")).status).toBe(200);
  });

  it("throttled answers 429 with Retry-After on the hub's operations", async () => {
    await faulted("throttled");
    const reply = await call("GET", "/pam/requests");
    expect(reply.status).toBe(429);
    expect(reply.retryAfter).toBe("30");
    expect(differences("/pam/requests", "get", reply)).toEqual([]);
  });

  it("bad data answers 502 with a problem of type bad_data", async () => {
    await faulted("bad_data");
    const reply = await call("GET", "/pam/requests");
    expect(reply.status).toBe(502);
    expect(reply.body.type).toBe("bad_data");
  });

  it("duplicate lists one request twice in a page", async () => {
    const id = await create();
    await faulted("duplicate");
    const reply = await call("GET", "/pam/requests");
    expect(reply.body.requests.map((item: { id: string }) => item.id)).toEqual([id, id]);
  });
});

describe("set-up, status, received fields and reset (SIM-MCK-06, SIM-MCK-10)", () => {
  it("refuses a groups body that does not match the contract", async () => {
    expect((await call("PUT", "/pam/groups", { body: { ...GROUPS, extra: true } })).status).toBe(400);
    expect((await call("PUT", "/pam/groups", { body: { ...GROUPS, supportMembers: ["someone@example.test"] } })).status).toBe(400);
  });

  it("shows its version, the interface it copies, the fault mode and the group membership, as the contract declares", async () => {
    const reply = await call("GET", "/pam/status");
    expect(differences("/pam/status", "get", reply)).toEqual([]);
    expect(reply.body).toMatchObject({ mock: "sys-012", mockVersion: "1.0.0", pamFaultMode: "none" });
    expect(reply.body.copiesInterface).toContain("SIM 5.3");
    expect(reply.body.supportGroupMembersNow).toEqual([]);
  });

  it("records each field received with its class, and notes an undeclared one as not approved", async () => {
    await call("POST", "/pam/requests", { body: { ...newRequest(), approver: "x" } });
    await create();
    const reply = await call("GET", "/pam/received-fields");
    expect(differences("/pam/received-fields", "get", reply)).toEqual([]);
    const byName = Object.fromEntries(reply.body.fields.map((field: { field: string; approved: boolean }) => [field.field, field.approved]));
    expect(byName).toMatchObject({ user: true, role: true, reason: true, minutes: true, approver: false });
  });

  it("reset removes every request and attempt and the set-up, returning the empty starting state", async () => {
    const id = await create();
    await approve(id, SUPPORT_MEMBER);
    expect((await call("POST", "/pam/reset")).status).toBe(204);

    expect((await call("GET", "/pam/requests")).body.requests).toEqual([]);
    expect((await call("GET", "/pam/approval-attempts")).body.attempts).toEqual([]);
    expect((await status()).supportGroupMembersNow).toEqual([]);
    expect((await read(id)).status).toBe(404);
  });

  it("the schemas this test relies on exist in the contract", () => {
    expect(validateSchema(CONTRACT, "ToolRequest", { id: "a", user: "u", role: "r", minutes: 1, submittedAt: "2026-12-01T09:00:00.000Z", state: "awaiting_approval", removal: "not_due" })).toEqual([]);
  });
});
