// T011 (FR-014, FR-016, FR-017, NFR-SEC-L01; T-ALOG-04, D-02, D-05): what the log and the event sender do for an
// administrator's change. A change to a configuration or totals table logs one entry that carries the old and new
// value and sends one `admin.action` after the store call succeeds. The writer refuses a value on any other table
// and on an access setting, so a business value never reaches the log. Several entries before one store call (a
// reorder) are all written first, and a `failed` entry follows each when the call, or a later entry, fails.
// The store, the log's backing store and the sender are in-memory stand-ins: arrangement only, no record content.
import { describe, expect, it } from "vitest";
import { createServiceCallContext, type AccessLogEntryInput as StoredEntry } from "../../connectors/record-store/port";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../../connectors/shared/result";
import { createAccessLog } from "../../services/bff/src/access/access-log";
import { type AccessRequest } from "../../services/bff/src/access/access-request";
import { withChangeLogged, withChangesLogged } from "../../services/bff/src/access/access-logging-steps";
import { REPORT_COLUMNS, reportPageOf } from "../../services/bff/src/api/access-report-csv";
import { viewOfEntry } from "../../services/bff/src/access/access-log-query";
import type { AccessEventFacts } from "../../services/bff/src/access/security-events";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";

const ADMIN = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b12";
const REQUEST = "req-admin-0001";
const NEW_ID = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b20";
const OTHER_ID = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b21";

interface World {
  request: AccessRequest;
  /** Everything that happened, in order: `append:<outcome>:<table>`, `store`, `event:<type>`. */
  steps: string[];
  entries: StoredEntry[];
  events: AccessEventFacts[];
}

/** An AccessRequest over a log whose store can be told to refuse the Nth append (1 counted). */
function worldWith(options: { failAppendNumber?: number } = {}): World {
  const steps: string[] = [];
  const entries: StoredEntry[] = [];
  const events: AccessEventFacts[] = [];
  let ids = 0;
  let appends = 0;
  const accessLog = createAccessLog({
    store: {
      async appendAccessLogEntry(_context, entry) {
        appends += 1;
        if (appends === options.failAppendNumber) return createFailureResult({ operation: "appendAccessLogEntry", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
        entries.push(entry);
        steps.push(`append:${entry.outcome}:${entry.recordTable}`);
        return createSuccessResult({ operation: "appendAccessLogEntry", value: { id: entry.id } });
      },
    },
    serviceContext: () => createServiceCallContext("BFF-SERVICE-IDENTITY", "MOCK-TOKEN-service", { requestIdentifier: REQUEST }),
    newId: () => { ids += 1; return `10000000-0000-4000-8000-${String(ids).padStart(12, "0")}`; },
  });
  const request = {
    caller: { objectId: ADMIN, tokenGroups: [], requestId: REQUEST, signedInUser: { reference: ADMIN, token: "test-only-token" } },
    store: {},
    dependencies: {
      accessLog, gateway: {}, settingsReader: {},
      diagnostics: { record: () => undefined },
      sendEvents: async (facts: AccessEventFacts) => { events.push(facts); steps.push(`event:${buildAccessEvents(facts, "2026-12-10T00:00:00Z").map((built) => built.event.type).join(",")}`); },
    },
    settings: undefined,
    user: { roles: ["hub_administrator"] },
  } as unknown as AccessRequest;
  return { request, steps, entries, events };
}

const succeeds = <T>(value: T) => async (): Promise<ConnectorResult<T>> => createSuccessResult({ operation: "store", value });
const fails = async (): Promise<ConnectorResult<never>> => createFailureResult({ operation: "store", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
const SAVED = { id: NEW_ID, version: "W/\"1\"" };

describe("one entry for an add, with the values (D-05 item 5)", () => {
  it("fr_017 names the new record up front, carries the new value and writes no second entry", async () => {
    const world = worldWith();
    const call = async () => { world.steps.push("store"); return createSuccessResult({ operation: "store", value: SAVED }); };
    const result = await withChangeLogged(world.request, {
      operation: "create", action: "create", storeTable: "srih_interactiontype", id: NEW_ID, newValue: '{"name":"Site visit"}', call,
    });
    expect(result.status).toBe("success");
    expect(world.entries).toHaveLength(1);
    expect(world.entries[0]).toMatchObject({ recordTable: "srih_interactiontype", recordIds: NEW_ID, newValue: '{"name":"Site visit"}', action: "create", outcome: "allowed" });
    expect(world.entries[0].oldValue).toBeUndefined();
    expect(world.steps).toEqual(["append:allowed:srih_interactiontype", "store", "event:admin.action"]);
  });

  it("fr_016 sends one admin.action, after the store call, keyed on the entry, with only F-008's detail keys", async () => {
    const world = worldWith();
    await withChangeLogged(world.request, { operation: "create", action: "create", storeTable: "srih_interactiontype", id: NEW_ID, newValue: "{}", call: succeeds(SAVED) });
    expect(world.events).toHaveLength(1);
    const [built] = buildAccessEvents(world.events[0], "2026-12-10T00:00:00Z");
    expect(built.event.type).toBe("admin.action");
    expect(built.event.scope).toBe("hub-wide");
    expect(built.event.sensitivity).toBe("general");
    expect(built.event.record).toEqual({ table: "srih_interactiontype", id: NEW_ID });
    expect(built.event.detail).toBe(`door=backend-for-frontend;requestId=${REQUEST};rows=1;adminRole=hub_administrator;action=create`);
    expect(built.eventKey).toContain(world.entries[0].id);
  });
});

describe("an edit carries the old and the new value", () => {
  it("fr_017 logs both, and sends admin.action with action=edit", async () => {
    const world = worldWith();
    await withChangeLogged(world.request, {
      operation: "update", action: "edit", storeTable: "srih_ratingvalue", id: OTHER_ID, oldValue: '{"name":"Cool"}', newValue: '{"name":"Cooler"}', call: succeeds({ version: "W/\"2\"" }),
    });
    expect(world.entries[0]).toMatchObject({ oldValue: '{"name":"Cool"}', newValue: '{"name":"Cooler"}', action: "edit" });
    expect(buildAccessEvents(world.events[0], "2026-12-10T00:00:00Z")[0].event.detail).toContain("action=edit");
  });

  it("fr_016 a failed store call logs a failed entry and sends no admin.action", async () => {
    const world = worldWith();
    const result = await withChangeLogged(world.request, { operation: "update", action: "edit", storeTable: "srih_ratingvalue", id: OTHER_ID, newValue: "{}", call: fails });
    expect(result.status).toBe("failure");
    expect(world.entries.map((entry) => entry.outcome)).toEqual(["allowed", "failed"]);
    expect(world.events).toHaveLength(0);
  });

  it("fr_016 an entry that cannot be written stops the change before the store is called", async () => {
    const world = worldWith({ failAppendNumber: 1 });
    let called = false;
    const result = await withChangeLogged(world.request, {
      operation: "update", action: "edit", storeTable: "srih_ratingvalue", id: OTHER_ID, newValue: "{}", call: async () => { called = true; return createSuccessResult({ operation: "store", value: {} }); },
    });
    expect(result.status === "failure" && result.error.category).toBe("log_unavailable");
    expect(called).toBe(false);
    expect(world.events).toHaveLength(0);
  });

  it("fr_016 a change to a business table sends no admin.action", async () => {
    const world = worldWith();
    await withChangeLogged(world.request, { operation: "update", action: "edit", storeTable: "srih_interaction", id: OTHER_ID, call: succeeds({ version: "W/\"2\"" }) });
    expect(world.events).toHaveLength(0);
  });
});

describe("T-ALOG-04 the writer refuses a value it must not log", () => {
  it.each([
    ["a business table", "srih_interaction", undefined],
    ["a person", "contact", undefined],
    ["the access log itself", "srih_accesslogentry", undefined],
    ["an access setting", "srih_setting", "access.hiddenFields"],
    ["an identity setting", "srih_setting", "identity.hubGroupRoles"],
    ["an unknown table", "srih_nosuchtable", undefined],
  ])("nfr_sec_l01 refuses oldValue and newValue on %s, and the change does not happen", async (_name, storeTable, settingKey) => {
    const world = worldWith();
    let called = false;
    const attempt = withChangeLogged(world.request, {
      operation: "update", action: "edit", storeTable, id: OTHER_ID, settingKey, oldValue: "secret old", newValue: "secret new",
      call: async () => { called = true; return createSuccessResult({ operation: "store", value: {} }); },
    });
    await expect(attempt).rejects.toThrow(/value/i);
    expect(called).toBe(false);
    expect(world.entries).toHaveLength(0);
  });

  it("nfr_sec_l01 a settings row that is not an access key may carry values", async () => {
    const world = worldWith();
    await withChangeLogged(world.request, {
      operation: "update", action: "edit", storeTable: "srih_setting", id: OTHER_ID, settingKey: "commitment.reminders", oldValue: "[7,1,0]", newValue: "[14,7,1,0]", call: succeeds({ version: "W/\"2\"" }),
    });
    expect(world.entries[0]).toMatchObject({ settingKey: "commitment.reminders", oldValue: "[7,1,0]", newValue: "[14,7,1,0]" });
  });

  it("nfr_sec_l01 the totals tables may carry a value", async () => {
    const world = worldWith();
    await withChangeLogged(world.request, { operation: "create", action: "create", storeTable: "srih_measureresult", id: NEW_ID, newValue: '{"met":true}', call: succeeds(SAVED) });
    expect(world.entries[0].newValue).toBe('{"met":true}');
    expect(world.events).toHaveLength(1);
  });
});

describe("a stored old value over 4,000 characters is cut (data-model 8)", () => {
  it("fr_017 logs the first part, ending …(cut), and the change completes", async () => {
    const world = worldWith();
    const long = "x".repeat(5000);
    const result = await withChangeLogged(world.request, { operation: "update", action: "edit", storeTable: "srih_setting", id: OTHER_ID, settingKey: "note.text", oldValue: long, newValue: "short", call: succeeds({ version: "W/\"2\"" }) });
    expect(result.status).toBe("success");
    const logged = world.entries[0].oldValue as string;
    expect(logged.length).toBeLessThanOrEqual(4000);
    expect(logged.endsWith("…(cut)")).toBe(true);
    expect(logged.startsWith("xxxx")).toBe(true);
  });

  it("fr_017 a value of exactly 4,000 characters is kept whole", async () => {
    const world = worldWith();
    await withChangeLogged(world.request, { operation: "update", action: "edit", storeTable: "srih_setting", id: OTHER_ID, settingKey: "note.text", oldValue: "y".repeat(4000), call: succeeds({ version: "W/\"2\"" }) });
    expect(world.entries[0].oldValue).toBe("y".repeat(4000));
  });
});

describe("several entries before one store call (a reorder, D-05 item 6)", () => {
  const entriesOf = (count: number) => Array.from({ length: count }, (_, index) => ({
    action: "edit" as const, storeTable: "srih_ratingvalue", id: `6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9c${String(index).padStart(2, "0")}`,
    oldValue: `{"order":${index}}`, newValue: `{"order":${index + 1}}`,
  }));

  it("fr_016 writes every entry first, calls the store once, then sends one admin.action each", async () => {
    const world = worldWith();
    const call = async () => { world.steps.push("store"); return createSuccessResult({ operation: "store", value: { written: [] } }); };
    const result = await withChangesLogged(world.request, { operation: "reorder", entries: entriesOf(3), call });
    expect(result.status).toBe("success");
    expect(world.steps.filter((step) => step === "store")).toHaveLength(1);
    expect(world.steps.indexOf("store")).toBe(3);
    expect(world.steps.filter((step) => step === "event:admin.action")).toHaveLength(3);
    expect(world.entries.map((entry) => entry.recordIds)).toEqual(entriesOf(3).map((entry) => entry.id));
  });

  it("fr_016 a later entry that cannot be written means no store call and a failed entry after each written one", async () => {
    const world = worldWith({ failAppendNumber: 3 });
    let called = false;
    const result = await withChangesLogged(world.request, { operation: "reorder", entries: entriesOf(3), call: async () => { called = true; return createSuccessResult({ operation: "store", value: {} }); } });
    expect(result.status === "failure" && result.error.category).toBe("log_unavailable");
    expect(called).toBe(false);
    expect(world.entries.map((entry) => entry.outcome)).toEqual(["allowed", "allowed", "failed", "failed"]);
    expect(world.events).toHaveLength(0);
  });

  it("fr_016 a failed store call gives each entry a failed entry and sends no admin.action", async () => {
    const world = worldWith();
    const result = await withChangesLogged(world.request, { operation: "reorder", entries: entriesOf(2), call: fails });
    expect(result.status).toBe("failure");
    expect(world.entries.map((entry) => entry.outcome)).toEqual(["allowed", "allowed", "failed", "failed"]);
    expect(world.events).toHaveLength(0);
  });
});

describe("the reviewer's list and export carry the values", () => {
  it("fr_017 the entry view keeps oldValue and newValue, and the export has them as two more columns", () => {
    const row = { id: "10000000-0000-4000-8000-000000000001", time: "2026-12-10T01:00:00Z", actingUser: ADMIN, requestId: REQUEST, action: "edit" as const, outcome: "allowed" as const, recordTable: "srih_ratingvalue", settingKey: "commitment.reminders", oldValue: "[7,1,0]", newValue: "[14,7,1,0]" };
    const view = viewOfEntry(row as never);
    expect(view).toMatchObject({ oldValue: "[7,1,0]", newValue: "[14,7,1,0]" });
    const columns = [...REPORT_COLUMNS];
    expect(columns).toContain("oldValue");
    expect(columns).toContain("newValue");
    const line = reportPageOf([view]).trimEnd();
    expect(line).toContain('"[14,7,1,0]"');
    expect(line.split(",").length).toBeGreaterThanOrEqual(columns.length);
  });
});
