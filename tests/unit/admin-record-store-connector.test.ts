// T011 (F-034 CR-04, CR-05, CR-06; T-ACTR-04): what CON-08 gives the administration area, seen from a caller.
// Four additions: a count with a query (count-only, service identity), a create-only usage mark, a create with a
// chosen id, and a change set of up to 200 writes. A refusal is proved by "nothing was sent" (fake client).
import { describe, expect, it } from "vitest";
import { loadAccessContracts } from "../../connectors/record-store/contract";
import { createServiceCallContext, type CallContext, type ServiceCallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createFakeWebApiClient, errorReplyOf, type FakeAnswer } from "../support/fake-web-api-client";

const USER_ID = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b12";
const NEW_ID = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b14";
const NO_CONTENT = { status: 204, body: undefined, headers: {} };
const MARK = { weekStart: "2026-11-30", user: USER_ID, mark: "held-business-role" } as const;

function connectorWith(answer: (request: unknown) => FakeAnswer) {
  const client = createFakeWebApiClient(answer);
  const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, backOffMilliseconds: 1 }, loadAccessContracts(), client);
  return { connector, client };
}

const userContext = (): CallContext => ({ identity: { kind: "signed-in", reference: USER_ID }, userToken: "test-only-MOCK-TOKEN-user", requestContext: createRequestContext() });
const serviceContext = (): ServiceCallContext => createServiceCallContext("BFF-SERVICE-IDENTITY", "test-only-MOCK-TOKEN-service", createRequestContext());
const categoryOf = (result: { status: string; error?: { category: string } }): string | undefined => (result.status === "failure" ? result.error?.category : undefined);

describe("T-ACTR-04 countRecords with a CountQuery is count-only", () => {
  it("fr_025 refuses a user's context before any call", async () => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: "3", headers: {} }));
    const result = await connector.countRecords(userContext() as unknown as ServiceCallContext, "weekly-activity", { where: { mark: "opened" } });
    expect(categoryOf(result)).toBe("not_allowed");
    expect(client.sent).toHaveLength(0);
  });

  it.each(["person", "access-log-entry", "setting", "organisation"] as const)("fr_025 refuses the table %s as bad_data before any call", async (table) => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: "3", headers: {} }));
    const result = await connector.countRecords(serviceContext(), table, { includeArchived: true });
    expect(categoryOf(result)).toBe("bad_data");
    expect(client.sent).toHaveLength(0);
  });

  it.each([
    ["four isSet fields", { isSet: ["a", "b", "c", "d"] }],
    ["a field the table does not have", { where: { noSuchField: "x" } }],
    ["a whereIn with no values", { whereIn: { field: "mark", values: [] } }],
    ["a whereIn with 101 values", { whereIn: { field: "mark", values: Array.from({ length: 101 }, () => "opened") } }],
    ["a range that is not a date", { range: { field: "weekStart", from: "yesterday", to: "2026-12-07" } }],
    ["a range that runs backwards", { range: { field: "weekStart", from: "2026-12-07", to: "2026-11-30" } }],
    ["a count asked for a scope with no sensitivity", { scope: "network" }],
  ])("fr_025 refuses %s as bad_data before any call", async (_name, query) => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: "3", headers: {} }));
    const result = await connector.countRecords(serviceContext(), "weekly-activity", query as never);
    expect(categoryOf(result)).toBe("bad_data");
    expect(client.sent).toHaveLength(0);
  });

  it("fr_019 asks for $count only and returns a number", async () => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: "7", headers: {} }));
    const result = await connector.countRecords(serviceContext(), "weekly-activity", {
      where: { mark: "opened" }, range: { field: "weekStart", from: "2026-11-30", to: "2026-12-07" },
    });
    expect(result.status === "success" && result.value).toBe(7);
    expect(client.sent).toHaveLength(1);
    const [request] = client.sent;
    expect(request.method).toBe("GET");
    expect(request.path.endsWith("/srih_weeklyactivities/$count")).toBe(true);
    expect(request.query?.$filter).toBe("srih_mark eq 'opened' and srih_weekstart ge 2026-11-30 and srih_weekstart lt 2026-12-07");
    expect(Object.keys(request.query ?? {})).toEqual(["$filter"]);
    expect(request.userToken).toBe("test-only-MOCK-TOKEN-service");
  });

  it("fr_025 counts with In, with 'is set' and with archived rows included", async () => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: "2", headers: {} }));
    await connector.countRecords(serviceContext(), "capture-item", { whereIn: { field: "status", values: ["new", "confirmed"] }, isSet: ["createdOn"], includeArchived: true });
    const filter = String(client.sent[0].query?.$filter);
    expect(filter).toContain("Microsoft.Dynamics.CRM.In(PropertyName='srih_status'");
    expect(filter).toContain("createdon ne null");
    expect(filter).toContain("statecode");
  });

  it("fr_025 still takes the scope and sensitivity cell of F-006's impact preview", async () => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: "3", headers: {} }));
    const result = await connector.countRecords(serviceContext(), "interaction", { scope: "network", sensitivity: "general" });
    expect(result.status === "success" && result.value).toBe(3);
    expect(client.sent[0].query?.$filter).toBe("srih_scope eq 'network' and srih_sensitivity eq 'general'");
  });

  it("fr_025 gives a garbled count as bad_data", async () => {
    const { connector } = connectorWith(() => ({ status: 200, body: { rows: [] }, headers: {} }));
    expect(categoryOf(await connector.countRecords(serviceContext(), "commitment", { includeArchived: false }))).toBe("bad_data");
  });
});

describe("markWeeklyActivity is create only", () => {
  it("fr_021 refuses a user's context before any call", async () => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    const result = await connector.markWeeklyActivity(userContext() as unknown as ServiceCallContext, MARK);
    expect(categoryOf(result)).toBe("not_allowed");
    expect(client.sent).toHaveLength(0);
  });

  it("fr_021 sends one PATCH with If-None-Match, on an id the same three values always give", async () => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    await connector.markWeeklyActivity(serviceContext(), MARK);
    await connector.markWeeklyActivity(serviceContext(), MARK);
    await connector.markWeeklyActivity(serviceContext(), { ...MARK, mark: "opened" });
    await connector.markWeeklyActivity(serviceContext(), { ...MARK, weekStart: "2026-12-07" });
    const paths = client.sent.map((request) => request.path);
    expect(client.sent.every((request) => request.method === "PATCH" && request.headers?.["If-None-Match"] === "*")).toBe(true);
    expect(paths[0]).toBe(paths[1]);
    expect(new Set(paths).size).toBe(3);
    expect(paths[0]).toMatch(/\/srih_weeklyactivities\([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\)$/);
    expect(client.sent[0].body).toEqual({ srih_weekstart: "2026-11-30", srih_user: USER_ID, srih_mark: "held-business-role" });
  });

  it("fr_022 a 412 means the mark is already there, and that is success", async () => {
    const { connector } = connectorWith(() => errorReplyOf(412, "A record with that key already exists."));
    expect((await connector.markWeeklyActivity(serviceContext(), MARK)).status).toBe("success");
  });

  it("fr_022 any other failure is returned, never thrown", async () => {
    const { connector } = connectorWith(() => errorReplyOf(403, "Not allowed."));
    expect(categoryOf(await connector.markWeeklyActivity(serviceContext(), MARK))).toBe("forbidden");
  });

  it.each([
    ["a date that is not a Monday", { ...MARK, weekStart: "2026-12-01" }],
    ["a week that is not a date", { ...MARK, weekStart: "this week" }],
    ["a user that is not an id", { ...MARK, user: "not-an-id" }],
    ["a mark kind that is not one of the two", { ...MARK, mark: "clicked" }],
  ])("fr_022 refuses %s as bad_data before any call", async (_name, mark) => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    expect(categoryOf(await connector.markWeeklyActivity(serviceContext(), mark as never))).toBe("bad_data");
    expect(client.sent).toHaveLength(0);
  });

  it("fr_022 the connector offers no way to change or remove a mark", () => {
    const { connector } = connectorWith(() => NO_CONTENT);
    const names = Object.getOwnPropertyNames(Object.getPrototypeOf(connector));
    expect(names.filter((name) => /weeklyactivity/i.test(name))).toEqual(["markWeeklyActivity"]);
  });
});

describe("createRecord with an id the caller chose (CR-05)", () => {
  it("fr_017 creates on that id and returns it", async () => {
    const { connector, client } = connectorWith(() => ({ status: 204, body: undefined, headers: { etag: 'W/"1"' } }));
    const result = await connector.createRecord(userContext(), "interaction-type", { code: "site-visit", name: "Site visit", internalOnly: false, active: true }, NEW_ID);
    expect(result.status === "success" && result.value.id).toBe(NEW_ID);
    expect(client.sent[0].path.endsWith(`/srih_interactiontypes(${NEW_ID})`)).toBe(true);
  });

  it("fr_017 refuses an id that is not a uuid before any call", async () => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    expect(categoryOf(await connector.createRecord(userContext(), "interaction-type", { code: "site-visit" }, "not-an-id"))).toBe("bad_data");
    expect(client.sent).toHaveLength(0);
  });
});

describe("a change set takes 2 to 200 writes (CR-06)", () => {
  const writes = (count: number) => Array.from({ length: count }, (_, index) => ({
    action: "create" as const, table: "interaction-type" as const, id: `6f1c1c2e-8f43-4d57-9a1e-${String(index).padStart(12, "0")}`,
    fields: { code: `type-${index}`, name: `Type ${index}`, internalOnly: false, active: true },
  }));

  it("fr_025 sends 200 writes as one batch and gives each write its version", async () => {
    const { connector, client } = connectorWith((request) => {
      const sent = (request as { body: { requests: unknown[] } }).body.requests;
      return { status: 200, headers: {}, body: { responses: sent.map((_, index) => ({ id: String(index + 1), status: 204, headers: { ETag: `W/"${index + 1}"` } })) } };
    });
    const result = await connector.applyChangeSet(userContext(), writes(200));
    expect(client.sent).toHaveLength(1);
    expect(client.sent[0].path.endsWith("/$batch")).toBe(true);
    expect(result.status === "success" && result.value.written).toHaveLength(200);
  });

  it.each([1, 201])("fr_025 refuses %i writes before any call", async (count) => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    expect(categoryOf(await connector.applyChangeSet(userContext(), writes(count)))).toBe("bad_data");
    expect(client.sent).toHaveLength(0);
  });
});
