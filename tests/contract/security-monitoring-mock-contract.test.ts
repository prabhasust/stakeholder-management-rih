// The security monitoring mock (SYS-011) against its contract file.
// TS-MOCK-01, TS-SIEM-09, TS-SIEM-10, TS-EVT-02: each operation answers as declared, an event with an extra field
// is refused, an alert names its rule and events and holds its channel message, and the filters return exact matches.
// Contract: specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { mountSecurityMonitoringMock } from "../../mocks/sys-011-security-monitoring";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import { validateResponse } from "../support/contract-validator";
import { setFault, startRun, type ConformanceRun } from "../support/conformance-harness";
import { eventOf, timeAfter } from "../support/security-event-fixtures";
import { targetFacts } from "../support/conformance-targets";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

const CONTRACT = "specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml";
const facts = targetFacts["security-monitoring"];

let server: RunningMockServer;

beforeAll(async () => {
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  mountSecurityMonitoringMock(backendRouter, manager);
  server = await startMockServer({ backendRouter, manager });
});
afterAll(async () => {
  await server.stop();
});

interface AlertBody {
  rule: string;
  triggeringEventIndexes: number[];
  channelMessage: string;
  elevationRequestId?: string;
}

/** Every part of a reply that a test reads. The contract check, not this type, says what a reply really holds. */
interface MockBody {
  accepted: number;
  events: SecurityEvent[];
  alerts: AlertBody[];
  fields: { field: string; dataClass: string; approved: boolean }[];
  elevations: unknown[];
  mock: string;
  mockVersion: string;
  copiesInterface: string;
  faultMode: string;
  eventCount: number;
}

interface Reply {
  status: number;
  body: MockBody;
  retryAfter: string | null;
}

async function call(run: ConformanceRun, method: string, path: string, options: { body?: unknown; bearer?: string; key?: string } = {}): Promise<Reply> {
  const headers: Record<string, string> = { authorization: `Bearer ${options.bearer ?? run.bearer}` };
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.key) headers["idempotency-key"] = options.key;
  const response = await fetch(`${run.runAddress}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined, retryAfter: response.headers.get("retry-after") };
}

/** Checks the reply against the contract's declared response for this operation. */
function differencesFromContract(path: string, method: string, reply: Reply, mediaType = "application/json"): string[] {
  return validateResponse(CONTRACT, path, method, reply.status, reply.body, mediaType);
}

const send = (run: ConformanceRun, body: unknown, key?: string) => call(run, "POST", "/siem/events", { body, key });
const list = (run: ConformanceRun, query = "") => call(run, "GET", `/siem/events${query}`);

describe("TS-MOCK-01 FR-028: each operation answers as the contract declares", () => {
  it("receives one event and a batch, and answers 202 with the count accepted", async () => {
    const run = await startRun(facts, server.baseUrl);

    const one = await send(run, eventOf());
    const many = await send(run, [eventOf(), eventOf({ type: "signin", detail: "action=signin" })]);

    expect(one.status).toBe(202);
    expect(differencesFromContract("/siem/events", "post", one)).toEqual([]);
    expect(one.body).toEqual({ accepted: 1 });
    expect(many.body).toEqual({ accepted: 2 });
  });

  it("lists received events, alerts, status and received fields", async () => {
    const run = await startRun(facts, server.baseUrl);
    await send(run, eventOf({ type: "record.export", detail: "rows=501" }));

    for (const [path, method] of [["/siem/alerts", "get"], ["/siem/status", "get"], ["/siem/received-fields", "get"]] as const) {
      const reply = await call(run, method.toUpperCase(), path);
      expect(reply.status, path).toBe(200);
      expect(differencesFromContract(path, method, reply), path).toEqual([]);
    }
    const listed = await list(run);
    expect(listed.status).toBe(200);
    expect(differencesFromContract("/siem/events", "get", listed)).toEqual([]);
  });

  it("reset empties the mock, which has no seed", async () => {
    const run = await startRun(facts, server.baseUrl);
    await send(run, eventOf({ type: "record.export", detail: "rows=501" }));

    expect((await call(run, "POST", "/siem/reset")).status).toBe(204);

    expect((await list(run)).body.events).toEqual([]);
    expect((await call(run, "GET", "/siem/alerts")).body.alerts).toEqual([]);
  });

  it("a repeated Idempotency-Key is accepted again and stores nothing new", async () => {
    const run = await startRun(facts, server.baseUrl);

    await send(run, [eventOf()], "batch-key-0001");
    const repeat = await send(run, [eventOf()], "batch-key-0001");

    expect(repeat.status).toBe(202);
    expect((await list(run)).body.events).toHaveLength(1);
  });

  it("refuses a token that is not a mock token with 401, and a persona that may not send with 403", async () => {
    const run = await startRun(facts, server.baseUrl);
    const readOnlyRun = await startRun(facts, server.baseUrl, "MOCK-READONLY-PERSONA");

    const notMock = await call(run, "GET", "/siem/status", { bearer: "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ4In0.c2ln" });
    const forbidden = await send(readOnlyRun, eventOf());

    expect(notMock.status).toBe(401);
    expect(differencesFromContract("/siem/status", "get", notMock, "application/problem+json")).toEqual([]);
    expect(forbidden.status).toBe(403);
    expect(differencesFromContract("/siem/events", "post", forbidden, "application/problem+json")).toEqual([]);
    expect((await list(readOnlyRun)).body.events).toEqual([]);
  });

  it("answers 429 with Retry-After when throttled and 503 when down, as declared", async () => {
    const run = await startRun(facts, server.baseUrl);

    await setFault(server.baseUrl, run, "throttled");
    const throttled = await send(run, eventOf());
    await setFault(server.baseUrl, run, "down");
    const down = await send(run, eventOf());

    expect(throttled.status).toBe(429);
    expect(throttled.retryAfter).toBe("30");
    expect(differencesFromContract("/siem/events", "post", throttled, "application/problem+json")).toEqual([]);
    expect(down.status).toBe(503);
    expect(differencesFromContract("/siem/events", "post", down, "application/problem+json")).toEqual([]);
  });

  it("the list routes answer 503 while the mock is down, as the contract declares, and 200 again when it is back", async () => {
    const run = await startRun(facts, server.baseUrl);

    await setFault(server.baseUrl, run, "down");
    const events = await list(run);
    const alerts = await call(run, "GET", "/siem/alerts");

    expect(events.status).toBe(503);
    expect(differencesFromContract("/siem/events", "get", events, "application/problem+json")).toEqual([]);
    expect(alerts.status).toBe(503);
    expect(differencesFromContract("/siem/alerts", "get", alerts, "application/problem+json")).toEqual([]);

    await setFault(server.baseUrl, run, "none");
    expect((await list(run)).status).toBe(200);
  });

  it("refuses a batch of more than 100 events with 400", async () => {
    const run = await startRun(facts, server.baseUrl);
    const reply = await send(run, Array.from({ length: 101 }, () => eventOf()));
    expect(reply.status).toBe(400);
    expect((await list(run)).body.events).toEqual([]);
  });
});

describe("TS-EVT-02 TS-EVT-03 TS-EVT-07 FR-010: what the mock refuses, and stores nothing", () => {
  const refused: [string, unknown][] = [
    ["an extra field", { ...eventOf(), workEmail: "synthetic.person@example.invalid" }],
    ["a missing field", (({ detail, ...rest }) => { void detail; return rest; })(eventOf())],
    ["an email address as the user", eventOf({ user: "synthetic.person@example.invalid" })],
    ["a key outside the detail list", eventOf({ detail: "colour=red" })],
    ["free text in the detail", eventOf({ detail: "the user asked for access" })],
    ["a detail carrying reason=", eventOf({ detail: "step=requested;reason=fix_a_fault" })],
    ["a denial with door and no requestId", eventOf({ type: "access.denied", result: "denied", detail: "door=bff" })],
    ["a denial with requestId and no door", eventOf({ type: "access.denied", result: "denied", detail: "requestId=req-1" })],
  ];

  it.each(refused)("answers 400 for %s and stores nothing", async (_description, event) => {
    const run = await startRun(facts, server.baseUrl);

    const reply = await send(run, event);

    expect(reply.status).toBe(400);
    expect(differencesFromContract("/siem/events", "post", reply, "application/problem+json")).toEqual([]);
    expect((await list(run)).body.events).toEqual([]);
  });

  it("refuses the whole batch when one event in it is refused", async () => {
    const run = await startRun(facts, server.baseUrl);

    const reply = await send(run, [eventOf(), { ...eventOf(), extra: "x" }]);

    expect(reply.status).toBe(400);
    expect((await list(run)).body.events).toEqual([]);
  });

  it("records the fields of a valid event as class security and approved", async () => {
    const run = await startRun(facts, server.baseUrl);
    await send(run, eventOf());

    const fields = (await call(run, "GET", "/siem/received-fields")).body.fields as { field: string; dataClass: string; approved: boolean }[];

    expect(fields.length).toBeGreaterThan(0);
    expect(fields.every((field) => field.dataClass === "security" && field.approved)).toBe(true);
  });

  it("records an undeclared field as not approved, so a conformance test that reads the record fails (SIM-MCK-10)", async () => {
    const run = await startRun(facts, server.baseUrl);
    await send(run, { ...eventOf(), workEmail: "synthetic.person@example.invalid" });

    const fields = (await call(run, "GET", "/siem/received-fields")).body.fields as { field: string; approved: boolean }[];

    expect(fields.find((field) => field.field === "workEmail")?.approved).toBe(false);
  });
});

describe("TS-SIEM-10 US2-9: filters return exactly the matches", () => {
  it("filters by type, by user and by time window", async () => {
    const run = await startRun(facts, server.baseUrl);
    const read1 = eventOf({ user: "synthetic-user-1", time: timeAfter(0) });
    const read2 = eventOf({ user: "synthetic-user-2", time: timeAfter(10) });
    const signin = eventOf({ type: "signin", user: "synthetic-user-1", time: timeAfter(20), detail: "action=signin" });
    await send(run, [read1, read2, signin]);

    const byType = await list(run, "?type=signin");
    const byUser = await list(run, "?user=synthetic-user-1");
    const byWindow = await list(run, `?from=${encodeURIComponent(timeAfter(5))}&to=${encodeURIComponent(timeAfter(15))}`);
    const byAll = await list(run, `?type=record.read&user=synthetic-user-1&from=${encodeURIComponent(timeAfter(-5))}&to=${encodeURIComponent(timeAfter(5))}`);

    expect(byType.body.events).toEqual([signin]);
    expect(byUser.body.events).toEqual([read1, signin]);
    expect(byWindow.body.events).toEqual([read2]);
    expect(byAll.body.events).toEqual([read1]);
  });

  it("answers 400 for an unknown type, a user that is an email address, and a window that is not a time", async () => {
    const run = await startRun(facts, server.baseUrl);

    expect((await list(run, "?type=record.delete")).status).toBe(400);
    expect((await list(run, "?user=someone%40example.invalid")).status).toBe(400);
    expect((await list(run, "?from=yesterday")).status).toBe(400);
  });
});

describe("TS-SIEM-09 FR-014 FR-015 US2-8 US2-9: alerts and the status page", () => {
  it("an alert names its rule and the events that raised it, and the channel message is on the alert and the status page", async () => {
    const run = await startRun(facts, server.baseUrl);
    await send(run, [eventOf(), eventOf({ type: "record.export", detail: "rows=501" })]);

    const alerts = (await call(run, "GET", "/siem/alerts")).body.alerts;
    const status = (await call(run, "GET", "/siem/status")).body;

    expect(alerts).toHaveLength(1);
    expect(alerts[0].rule).toBe("mass_export");
    expect(alerts[0].triggeringEventIndexes).toEqual([1]);
    expect(alerts[0].channelMessage.length).toBeGreaterThan(0);
    expect(status.alerts.map((alert: { channelMessage: string }) => alert.channelMessage)).toEqual([alerts[0].channelMessage]);
  });

  it("the channel message holds the rule name and identifiers only, never the event's detail text", async () => {
    const run = await startRun(facts, server.baseUrl);
    await send(run, eventOf({ type: "record.export", detail: "rows=501" }));

    const message = (await call(run, "GET", "/siem/alerts")).body.alerts[0].channelMessage as string;

    expect(message).toContain("mass_export");
    expect(message).not.toContain("rows=501");
  });

  it("an elevation start raises an alert naming the elevation request, and the status page shows its start and end", async () => {
    const run = await startRun(facts, server.baseUrl);
    const requestId = "11111111-1111-4111-8111-111111111111";
    const elevation = (step: string, minutes: number) => eventOf({
      type: "privilege.elevated",
      user: "synthetic-support-1",
      record: { table: "srih_elevationrequest", id: requestId },
      detail: `step=${step}`,
      time: timeAfter(minutes),
    });
    await send(run, elevation("started", 0));
    await send(run, elevation("ended", 60));

    const alerts = (await call(run, "GET", "/siem/alerts")).body.alerts;
    const status = (await call(run, "GET", "/siem/status")).body;

    expect(alerts).toHaveLength(1);
    expect(alerts[0].rule).toBe("privilege_elevation");
    expect(alerts[0].elevationRequestId).toBe(requestId);
    expect(status.elevations).toEqual([
      { elevationRequestId: requestId, user: "synthetic-support-1", startedAt: timeAfter(0), endedAt: timeAfter(60) },
    ]);
  });

  it("the status page names the mock, its version and the interface it copies", async () => {
    const run = await startRun(facts, server.baseUrl);

    const status = (await call(run, "GET", "/siem/status")).body;

    expect(status).toMatchObject({ mock: "sys-011", mockVersion: "1.0.0", faultMode: "none", eventCount: 0 });
    expect(status.copiesInterface).toContain("SIM 5.2");
  });

  it("the export threshold is a setting of the run, read when the mock is mounted", async () => {
    const backendRouter = new BackendRouter();
    const manager = new MockRunManager();
    mountSecurityMonitoringMock(backendRouter, manager, { exportAlertThresholdRows: 1000 });
    const raised = await startMockServer({ backendRouter, manager });
    try {
      const run = await startRun(facts, raised.baseUrl);
      await send(run, eventOf({ type: "record.export", detail: "rows=501" }));
      expect((await call(run, "GET", "/siem/alerts")).body.alerts).toEqual([]);
    } finally {
      await raised.stop();
    }
  });
});
