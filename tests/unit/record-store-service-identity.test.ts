// T010 (T-LOG-11 connector part and the fault cases; FR-015, FR-017, NFR-SEC-A11): CON-08's two operations for the
// backend service identity, appendAccessLogEntry and countRecords, take only a service context, and every other
// operation still refuses one (AM-13, DEC-F006-20). F-005 has no fake Web API client (Observed), so this file uses
// tests/support/fake-web-api-client.ts: a refusal is proved by "nothing was sent".
import { describe, expect, it } from "vitest";
import { loadAccessContracts } from "../../connectors/record-store/contract";
import { createServiceCallContext, type CallContext, type ServiceCallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS, type RecordStoreConnectorSettings } from "../../connectors/record-store/settings";
import { interpretVendorReply } from "../../connectors/record-store/vendor-errors";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createFakeWebApiClient, errorReplyOf, type FakeAnswer, type FakeWebApiClient } from "../support/fake-web-api-client";

const ENTRY_ID = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b11";
const USER_ID = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b12";
const RECORD_ID = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b13";
const SERVICE_TOKEN = "test-only-MOCK-TOKEN-service-identity";
const NO_CONTENT = { status: 204, body: undefined, headers: {} };

const entry = { id: ENTRY_ID, actingUser: USER_ID, requestId: "r1", action: "read" as const, outcome: "refused" as const, receipt: "scope" as const };

function connectorWith(answer: (request: unknown) => FakeAnswer, settings: Partial<RecordStoreConnectorSettings> = {}): { connector: RecordStoreConnector; client: FakeWebApiClient } {
  const client = createFakeWebApiClient(answer);
  const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, backOffMilliseconds: 1, ...settings }, loadAccessContracts(), client);
  return { connector, client };
}

function userContext(): CallContext {
  return { identity: { kind: "signed-in", reference: USER_ID }, userToken: "test-only-MOCK-TOKEN-user", requestContext: createRequestContext() };
}

function serviceContext(): ServiceCallContext {
  return createServiceCallContext("BFF-SERVICE-IDENTITY", SERVICE_TOKEN, createRequestContext());
}

function categoryOf(result: { status: string; error?: { category: string } }): string | undefined {
  return result.status === "failure" ? result.error?.category : undefined;
}

describe("T-LOG-11 the two service operations refuse a signed-in user's context before sending (AM-13)", () => {
  it("nfr_sec_a11 appendAccessLogEntry refuses a user's context as not_allowed", async () => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    const result = await connector.appendAccessLogEntry(userContext() as unknown as ServiceCallContext, entry);
    expect(categoryOf(result)).toBe("not_allowed");
    expect(client.sent).toHaveLength(0);
  });

  it("nfr_sec_a11 countRecords refuses a user's context as not_allowed", async () => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: 3, headers: {} }));
    const result = await connector.countRecords(userContext() as unknown as ServiceCallContext, "interaction", { scope: "network", sensitivity: "general" });
    expect(categoryOf(result)).toBe("not_allowed");
    expect(client.sent).toHaveLength(0);
  });

  it("nfr_sec_a11 every other operation refuses a service context before sending, as F-005 requires", async () => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    const context = serviceContext() as unknown as CallContext;
    const results = [
      await connector.createRecord(context, "interaction", { subject: "x" }),
      await connector.readRecord(context, "interaction", RECORD_ID, ["subject"]),
      await connector.listRecords(context, "interaction", {}),
      await connector.updateRecord(context, "interaction", RECORD_ID, "W/\"1\"", { subject: "y" }),
      await connector.archiveRecord(context, "interaction", RECORD_ID, "W/\"1\""),
      await connector.associate(context, "interaction", RECORD_ID, "topics", RECORD_ID),
      await connector.searchRecords(context, "keyword"),
      await connector.listChangesSince(context, "interaction"),
      await connector.readChangeHistory(context, "interaction", RECORD_ID),
    ];
    expect(results.map(categoryOf)).toEqual(Array(9).fill("forbidden"));
    expect(client.sent).toHaveLength(0);
  });
});

describe("RS-15 the log is never changed through the port (NFR-DAT-02)", () => {
  it.each(["updateRecord", "archiveRecord", "associate"] as const)("fr_017 %s on the access log refuses before sending with RS-15", async (operation) => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    const calls = {
      updateRecord: () => connector.updateRecord(userContext(), "access-log-entry", ENTRY_ID, "W/\"1\"", { detail: "mode=repair" }),
      archiveRecord: () => connector.archiveRecord(userContext(), "access-log-entry", ENTRY_ID, "W/\"1\""),
      associate: () => connector.associate(userContext(), "access-log-entry", ENTRY_ID, "topics", RECORD_ID),
    };
    const result = await calls[operation]();
    expect(result.status === "failure" && result.error).toMatchObject({ category: "bad_data", ruleId: "RS-15" });
    expect(client.sent).toHaveLength(0);
  });
});

describe("the store's RS-14 and RS-15 refusals map to shared categories", () => {
  it.each([
    [403, "SRIH:RS-15:srih_detail", "not_allowed", "RS-15"],
    [403, "SRIH:RS-14:srih_scope", "not_allowed", "RS-14"],
    [400, "SRIH:RS-14:srih_scope", "bad_data", "RS-14"],
  ])("fr_015 %i %s is %s", (status, message, category, ruleId) => {
    expect(interpretVendorReply(errorReplyOf(status, message))).toMatchObject({ category, ruleId });
  });

  it("fr_015 a 403 with no SRIH rule stays forbidden", () => {
    expect(interpretVendorReply(errorReplyOf(403, "The user lacks the privilege"))?.category).toBe("forbidden");
  });
});

describe("appendAccessLogEntry writes the entry under the BFF's logEntryId (tasks feedback 4 item 4)", () => {
  it("fr_015 sends one create with the entry's id as srih_accesslogentryid and the service token, and returns that id", async () => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    const result = await connector.appendAccessLogEntry(serviceContext(), entry);
    expect(result.status === "success" && result.value).toEqual({ id: ENTRY_ID });
    expect(client.sent).toHaveLength(1);
    expect(client.sent[0]).toMatchObject({ method: "POST", path: "/api/data/v9.2/srih_accesslogentries", userToken: SERVICE_TOKEN });
    expect(client.sent[0].body).toEqual({
      srih_accesslogentryid: ENTRY_ID, srih_actinguser: USER_ID, srih_requestid: "r1", srih_action: "read", srih_outcome: "refused", srih_receipt: "scope",
    });
  });

  it("fr_015 an entry with no id is refused before sending", async () => {
    const { connector, client } = connectorWith(() => NO_CONTENT);
    const { id: _dropped, ...withoutId } = entry;
    const result = await connector.appendAccessLogEntry(serviceContext(), withoutId as typeof entry);
    expect(categoryOf(result)).toBe("bad_data");
    expect(client.sent).toHaveLength(0);
  });
});

describe("countRecords asks for a count only (R-12, DEC-F006-12)", () => {
  it("fr_012 returns an integer from a $count request with only the scope and sensitivity filter", async () => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: 12, headers: {} }));
    const result = await connector.countRecords(serviceContext(), "interaction", { scope: "retail-facing", sensitivity: "sensitive" });
    expect(result.status === "success" && result.value).toBe(12);
    expect(client.sent).toHaveLength(1);
    expect(client.sent[0]).toMatchObject({ method: "GET", path: "/api/data/v9.2/srih_interactions/$count", userToken: SERVICE_TOKEN });
    expect(client.sent[0].query).toEqual({ $filter: "srih_scope eq 'retail-facing' and srih_sensitivity eq 'sensitive'" });
  });

  it("fr_012 a timeout is retried up to F-005's retryLimit, then returns timeout", async () => {
    const { connector, client } = connectorWith(() => "timeout");
    const result = await connector.countRecords(serviceContext(), "interaction", { scope: "network", sensitivity: "general" });
    expect(categoryOf(result)).toBe("timeout");
    expect(result.retryCount).toBe(DEFAULT_CONNECTOR_SETTINGS.retryLimit);
    expect(client.sent).toHaveLength(DEFAULT_CONNECTOR_SETTINGS.retryLimit + 1);
  });

  it("fr_012 a throttle whose Retry-After is longer than the call budget returns throttled with the wait", async () => {
    const { connector } = connectorWith(() => errorReplyOf(429, "Too many requests", { "retry-after": "5" }), { callBudgetMilliseconds: 1000 });
    const result = await connector.countRecords(serviceContext(), "interaction", { scope: "network", sensitivity: "general" });
    expect(result.status === "failure" && result.error).toMatchObject({ category: "throttled", retryAfterMilliseconds: 5000 });
  });
});

// Built in T075 (its test line: "T010 fault part"); this case fails until then.
describe("changeScopeAndSensitivity is never retried (T075)", () => {
  type ScopeChangeCall = (context: CallContext, table: string, id: string, version: string,
    target: { scope: string; sensitivity: string }, log: { requestId: string }) => Promise<{ status: string; retryCount?: number; error?: { category: string } }>;

  it.each([["timeout" as const], [errorReplyOf(429, "Too many requests", { "retry-after": "1" })]])("fr_013 one attempt only on %s", async (answer) => {
    const { connector, client } = connectorWith(() => answer);
    const changeScope = (connector as unknown as { changeScopeAndSensitivity: ScopeChangeCall }).changeScopeAndSensitivity.bind(connector);
    const result = await changeScope(userContext(), "interaction", RECORD_ID, "W/\"1\"", { scope: "network", sensitivity: "general" }, { requestId: "r1" });
    expect(result.status).toBe("failure");
    expect(result.retryCount).toBe(0);
    expect(client.sent).toHaveLength(1);
  });

  const reply = { ChildrenReset: 2, LinksReset: 3, DocumentsHeld: 1, Version: "W/\"2\"", LogEntryId: "00000000-0000-4000-8000-00000000f001" };

  it("fr_013 sends the bound action with If-Match and returns the counts and the entry id", async () => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: reply, headers: {} }));
    const result = await connector.changeScopeAndSensitivity(userContext(), "interaction", RECORD_ID, "W/\"1\"",
      { scope: "retail-facing", sensitivity: "sensitive" }, { requestId: "r1" });
    expect(result).toMatchObject({ status: "success", value: { version: "W/\"2\"", childrenReset: 2, linksReset: 3, documentsHeld: 1, logEntryId: reply.LogEntryId } });
    expect(client.sent[0]).toMatchObject({ method: "POST", headers: { "If-Match": "W/\"1\"" }, body: { Scope: "retail-facing", Sensitivity: "sensitive", LogRequestId: "r1" } });
    expect(client.sent[0].path).toMatch(/\(.+\)\/Microsoft\.Dynamics\.CRM\.srih_ChangeScopeAndSensitivity$/);
  });

  it("fr_013 a reply with a property the contract does not declare is refused as bad_data", async () => {
    const { connector } = connectorWith(() => ({ status: 200, body: { ...reply, Extra: 1 }, headers: {} }));
    const result = await connector.changeScopeAndSensitivity(userContext(), "interaction", RECORD_ID, "W/\"1\"",
      { scope: "network", sensitivity: "general" }, { requestId: "r1" });
    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data" } });
  });

  it("fr_017 a 503 naming the access log entry is log_unavailable: the store wrote nothing, so nothing changed", async () => {
    const message = "SRIH:RS-14:srih_accesslogentryid The access log entry could not be written; nothing was changed.";
    const { connector, client } = connectorWith(() => errorReplyOf(503, message));
    const result = await connector.changeScopeAndSensitivity(userContext(), "interaction", RECORD_ID, "W/\"1\"",
      { scope: "network", sensitivity: "general" }, { requestId: "r1" });
    expect(result).toMatchObject({ status: "failure", error: { category: "log_unavailable" } });
    expect(client.sent).toHaveLength(1);
  });

  it("fr_043 a stale version is a conflict, sent once and returned at once", async () => {
    const { connector, client } = connectorWith(() => errorReplyOf(412, "The version of the record has changed."));
    const result = await connector.changeScopeAndSensitivity(userContext(), "interaction", RECORD_ID, "W/\"1\"",
      { scope: "network", sensitivity: "general" }, { requestId: "r1" });
    expect(result).toMatchObject({ status: "failure", retryCount: 0, error: { category: "conflict" } });
    expect(client.sent).toHaveLength(1);
  });

  it("fr_014 a target of hub-wide is refused before any request (CHK019)", async () => {
    const { connector, client } = connectorWith(() => ({ status: 200, body: reply, headers: {} }));
    const result = await connector.changeScopeAndSensitivity(userContext(), "interaction", RECORD_ID, "W/\"1\"",
      { scope: "hub-wide", sensitivity: "general" }, { requestId: "r1" });
    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "scope" } });
    expect(client.sent).toHaveLength(0);
  });
});
