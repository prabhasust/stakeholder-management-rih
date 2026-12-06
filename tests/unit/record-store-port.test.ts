// The record store port refuses a service identity, offers no delete, bounds its input, and gives each vendor
// reply the category the connector specification lists (T-ID-01, T-OPS-06, T-OPS-08, T-SHR-01; FR-001 to FR-004).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { interpretVendorReply } from "../../connectors/record-store/vendor-errors";
import { startConnectorHarness, requestLogOf, type ConnectorHarness } from "../support/records-connector-harness";

let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const serviceContext = () => ({ ...harness.as("SEED-USER-004"), identity: { kind: "service" as const, reference: "SERVICE-1" } });
const ID = "00000000-0000-4000-8000-0000000000aa";

describe("T-ID-01 a service identity is refused before any call", () => {
  it("returns forbidden from every operation and sends nothing to the mock", async () => {
    const context = serviceContext();
    const results = [
      await harness.connector.health(context),
      await harness.connector.createRecord(context, "interaction", { subject: "x" }),
      await harness.connector.readRecord(context, "interaction", ID, ["subject"]),
      await harness.connector.listRecords(context, "interaction", {}),
      await harness.connector.updateRecord(context, "interaction", ID, "W/\"1\"", { subject: "y" }),
      await harness.connector.archiveRecord(context, "interaction", ID, "W/\"1\""),
      await harness.connector.associate(context, "interaction", ID, "topics", ID),
      await harness.connector.searchRecords(context, "keyword"),
      await harness.connector.listChangesSince(context, "interaction"),
      await harness.connector.readChangeHistory(context, "interaction", ID),
    ];
    for (const result of results) {
      expect(result.status).toBe("failure");
      expect(result.status === "failure" && result.error.category).toBe("forbidden");
    }
    expect(requestLogOf(harness)).toHaveLength(0);
  });
});

describe("T-OPS-06 the port has no delete and no restore", () => {
  it("lists the port's operations and neither of those", () => {
    const result = harness.connector.capabilities();
    expect(result.status).toBe("success");
    const names = result.status === "success" ? result.value : [];
    expect([...names].sort()).toEqual([
      "archiveRecord", "associate", "capabilities", "createRecord", "health", "listChangesSince",
      "listRecords", "readChangeHistory", "readRecord", "searchRecords", "updateRecord",
    ]);
    expect(names.some((name) => /delete|restore/i.test(name))).toBe(false);
    expect((harness.connector as unknown as Record<string, unknown>).deleteRecord).toBeUndefined();
  });
});

describe("T-OPS-08 input limits are checked before any call", () => {
  it("refuses a 101-character keyword as bad_data and sends nothing", async () => {
    const result = await harness.connector.searchRecords(harness.as("SEED-USER-004"), "k".repeat(101));
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect(requestLogOf(harness)).toHaveLength(0);
  });

  it("refuses an empty keyword, a page size above 100 and a table the port does not know", async () => {
    const context = harness.as("SEED-USER-004");
    expect((await harness.connector.searchRecords(context, "")).status).toBe("failure");
    expect((await harness.connector.listRecords(context, "interaction", { pageSize: 101 })).status).toBe("failure");
    expect((await harness.connector.listRecords(context, "not-a-table" as never, {})).status).toBe("failure");
    expect(requestLogOf(harness)).toHaveLength(0);
  });
});

describe("T-SHR-01 each vendor reply gives exactly the category the specification lists", () => {
  const reply = (status: number, message = "x", headers: Record<string, string> = {}) => ({ status, body: { error: { code: "0x1", message } }, headers });
  const categoryOf = (status: number, message?: string, headers?: Record<string, string>) => interpretVendorReply(reply(status, message, headers))?.category;

  it.each([
    [400, "bad_data"], [401, "unauthorised"], [403, "forbidden"], [404, "not_found"], [412, "conflict"],
    [429, "throttled"], [503, "unavailable"], [500, "unavailable"],
  ])("maps %i to %s", (status, expected) => {
    expect(categoryOf(status)).toBe(expected);
  });

  it("names the rule and the field of a refusal the store makes with SRIH:<rule>:<column>", () => {
    const interpreted = interpretVendorReply(reply(400, "SRIH:RS-04:srih_role"), (column) => (column === "srih_role" ? "role" : undefined));
    expect(interpreted).toMatchObject({ category: "bad_data", ruleId: "RS-04", fieldName: "role" });
  });

  it("names no rule for another 400", () => {
    expect(interpretVendorReply(reply(400, "The $filter cannot be read"))).toEqual({ category: "bad_data" });
  });

  it("carries Retry-After as milliseconds on a 429", () => {
    expect(interpretVendorReply(reply(429, "slow down", { "retry-after": "30" }))).toMatchObject({ category: "throttled", retryAfterMilliseconds: 30000 });
  });

  it("gives nothing for a success", () => {
    expect(interpretVendorReply({ status: 200, body: {}, headers: {} })).toBeUndefined();
    expect(interpretVendorReply({ status: 204, body: undefined, headers: {} })).toBeUndefined();
  });
});
