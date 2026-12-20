// F-045 T011 (T-CALL-01; FR-001, FR-002, NFR-SEC-A11, US2-9; record-store-f045-delta.md section 3; policy-watch-ports.md section 2):
// the policy watch read's call context and store port. The context is branded and holds the watch persona's token; the port
// gives it exactly three operations; every other operation of the connector refuses it before a request is built; outside
// simulated mode all three are `unavailable`. The mock is the real records mock (RS-47 to RS-52), so these are the calls the
// job will make.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createReminderCheckCallContext } from "../../../connectors/record-store/port";
import {
  createPolicyWatchCallContext, isPolicyWatchCallContext, POLICY_WATCH_OPERATIONS, type PolicyWatchStorePort, type StoredReadPosition, type WatchItemWrite,
} from "../../../connectors/record-store/policy-watch-store";
import { createRequestContext } from "../../../connectors/shared/request-context";
import { resolveSeededUserId } from "../../../data/synthetic/seeded-users";
import { requestLogOf } from "../../support/records-connector-harness";
import { LEAD, startRegisterStoreHarness, type RegisterStoreHarness } from "../../support/register-store-harness";

// A plain placeholder: these calls are refused before any value is used.
const NOT_USED = "test-only";

const PERSONA_ID = "MOCK-RECORDS-POLICY-WATCH-PERSONA";
const RESPONSIBLE = resolveSeededUserId(LEAD) as string;

let simulated: RegisterStoreHarness;
let sandbox: RegisterStoreHarness;
beforeAll(async () => {
  simulated = await startRegisterStoreHarness();
  sandbox = await startRegisterStoreHarness({}, { mode: "sandbox" });
});
afterAll(async () => { await simulated.close(); await sandbox.close(); });

const tokenOf = (harness: RegisterStoreHarness) => (harness.running.run as unknown as { policyWatchToken: string }).policyWatchToken;
const contextOf = (harness: RegisterStoreHarness) => createPolicyWatchCallContext("policy-watch-read", tokenOf(harness), createRequestContext());
const portOf = (harness: RegisterStoreHarness): PolicyWatchStorePort => harness.connector;
const failureOf = (result: { status: string; error?: { category: string } }) => (result.status === "failure" ? result.error?.category : undefined);

let counter = 731000;
const itemWrite = (overrides: Partial<WatchItemWrite> = {}): WatchItemWrite => ({
  sourceId: "SYS-013-feeds-mock", sourceItemId: `PACK-ITEM-${(counter += 1)}`, kind: "consultation", title: "SIMULATED consultation",
  organisationName: "City and Environment Directorate", publishedAt: "2026-12-01T01:00:00.000Z", link: "https://feeds.example/item",
  opensAt: "2026-12-01T01:00:00.000Z", closesAt: "2027-01-01T01:00:00.000Z", questions: ["Question one?", "Question two?"],
  lastSeenAt: "2026-12-18T01:00:00.000Z", scope: "network", sensitivity: "general", responsiblePerson: RESPONSIBLE, ...overrides,
});

describe("T-CALL-01 the call context (fr_001, nfr_sec_a11)", () => {
  it("is branded, carries the watch persona's token and a service identity, and a cast object is not one", () => {
    const context = contextOf(simulated);
    expect(isPolicyWatchCallContext(context)).toBe(true);
    expect(context.policyWatchToken).toBe(tokenOf(simulated));
    expect(context.identity.kind).toBe("service");
    expect(isPolicyWatchCallContext({ identity: { kind: "service", reference: "x" }, policyWatchToken: NOT_USED, requestContext: createRequestContext() })).toBe(false);
    expect(isPolicyWatchCallContext(createReminderCheckCallContext("records-reminder-check", NOT_USED, createRequestContext()))).toBe(false);
  });

  it("gives the port exactly three operations", () => {
    expect([...POLICY_WATCH_OPERATIONS]).toEqual(["readWatchState", "upsertWatchItem", "saveReadPosition"]);
  });

  it("refuses every other operation of the connector, by type and at run time, with no request sent", async () => {
    const connector = simulated.connector;
    const context = contextOf(simulated);
    const before = requestLogOf(simulated).length;
    const id = randomUUID();
    const results = [
      // @ts-expect-error a watch context is not a user's context
      await connector.readRecord(context, "person", id, ["id"]),
      // @ts-expect-error a watch context is not a user's context
      await connector.listRecords(context, "issue", { fields: ["id"], pageSize: 5 }),
      // @ts-expect-error a watch context is not a user's context
      await connector.createRecord(context, "watch-receipt", {}, id),
      // @ts-expect-error a watch context is not a user's context
      await connector.updateRecord(context, "watch-item", id, "1", {}),
    ];
    expect(results.map(failureOf).every((category) => category !== undefined)).toBe(true);
    expect(requestLogOf(simulated).length).toBe(before);
  });

  it("refuses the watch operations to every other service context (not_allowed) with no request sent", async () => {
    const port = portOf(simulated);
    const other = createReminderCheckCallContext("records-reminder-check", NOT_USED,createRequestContext());
    const before = requestLogOf(simulated).length;
    const results = [
      // @ts-expect-error a reminder context is not a watch context
      await port.readWatchState(other, "SYS-013-feeds-mock", ["PACK-ITEM-730001"]),
      // @ts-expect-error a reminder context is not a watch context
      await port.upsertWatchItem(other, itemWrite()),
      // @ts-expect-error a reminder context is not a watch context
      await port.saveReadPosition(other, positionWrite()),
    ];
    expect(results.map(failureOf)).toEqual(["not_allowed", "not_allowed", "not_allowed"]);
    expect(requestLogOf(simulated).length).toBe(before);
  });
});

function positionWrite(overrides: Partial<StoredReadPosition> = {}): StoredReadPosition {
  return {
    sourceId: "SYS-013-feeds-mock", feed: "policy_items", lastAttemptAt: "2026-12-18T01:00:00.000Z", lastOutcome: "failed",
    lastFailureCategory: "unavailable", scope: "network", sensitivity: "general", ...overrides,
  };
}

describe("T-CALL-01 upsertWatchItem (fr_002)", () => {
  it("creates once, then updates the same item with created false, keeping its id and fixed fields", async () => {
    const port = portOf(simulated);
    const item = itemWrite();
    const first = await port.upsertWatchItem(contextOf(simulated), item);
    expect(first.status).toBe("success");
    const created = (first as { value: { id: string; created: boolean } }).value;
    expect(created.created).toBe(true);

    const second = await port.upsertWatchItem(contextOf(simulated), { ...item, title: "SIMULATED title, republished", closesAt: "2027-02-01T01:00:00.000Z" });
    const updated = (second as { value: { id: string; created: boolean } }).value;
    expect(updated).toEqual({ id: created.id, created: false });
    const stored = simulated.running.mock.readRow(simulated.running.run.runId, "srih_watchitems", created.id) as Record<string, unknown>;
    expect(stored.srih_title).toBe("SIMULATED title, republished");
    expect(stored.srih_closesat).toBe("2027-02-01T01:00:00.000Z");
    expect(simulated.running.mock.readRows(simulated.running.run.runId, "srih_watchitems").filter((row) => row.srih_sourceitemid === item.sourceItemId)).toHaveLength(1);
  });

  it("makes every call as the watch persona and no other", async () => {
    const port = portOf(simulated);
    await port.upsertWatchItem(contextOf(simulated), itemWrite());
    const log = (simulated.running.manager.status(simulated.running.run.runId)?.requestLog ?? []) as Array<{ persona?: string }>;
    const personas = new Set(log.slice(-4).map((entry) => entry.persona));
    expect([...personas]).toEqual([PERSONA_ID]);
  });

  it("refuses a field the data model does not list, naming it and sending nothing", async () => {
    const before = requestLogOf(simulated).length;
    const result = await portOf(simulated).upsertWatchItem(contextOf(simulated), { ...itemWrite(), notAField: 1 } as unknown as WatchItemWrite);
    expect(failureOf(result)).toBe("bad_data");
    expect(requestLogOf(simulated).length).toBe(before);
  });
});

describe("T-CALL-01 saveReadPosition and readWatchState (fr_001)", () => {
  it("stores since, seenAtSince, lastSuccessAt, lastAttemptAt, lastOutcome and lastFailureCategory, and reads them back", async () => {
    const port = portOf(simulated);
    const sourceId = "SYS-013-feeds-mock";
    expect((await port.saveReadPosition(contextOf(simulated), positionWrite())).status).toBe("success");
    const next = positionWrite({
      since: "2026-12-17T01:00:00.000Z", seenAtSince: ["PACK-ITEM-730001", "PACK-ITEM-720001"], lastSuccessAt: "2026-12-18T01:00:00.000Z",
      lastAttemptAt: "2026-12-18T01:00:00.000Z", lastOutcome: "succeeded", lastFailureCategory: undefined,
    });
    expect((await port.saveReadPosition(contextOf(simulated), next)).status).toBe("success");
    const read = await port.readWatchState(contextOf(simulated), sourceId, []);
    expect(read.status).toBe("success");
    const state = (read as { value: { position?: StoredReadPosition; items: readonly unknown[] } }).value;
    expect(state.position).toMatchObject({
      sourceId, feed: "policy_items", since: "2026-12-17T01:00:00.000Z", seenAtSince: ["PACK-ITEM-730001", "PACK-ITEM-720001"],
      lastSuccessAt: "2026-12-18T01:00:00.000Z", lastOutcome: "succeeded",
    });
    // One row per source and feed: the second save changed the first.
    expect(simulated.running.mock.readRows(simulated.running.run.runId, "srih_watchreadpositions")).toHaveLength(1);
  });

  it("returns the id of each stored watch item asked about, and nothing for one never stored", async () => {
    const port = portOf(simulated);
    const item = itemWrite();
    const stored = (await port.upsertWatchItem(contextOf(simulated), item) as { value: { id: string } }).value;
    const read = await port.readWatchState(contextOf(simulated), item.sourceId, [item.sourceItemId, "PACK-ITEM-739001"]);
    expect((read as { value: { items: readonly unknown[] } }).value.items).toEqual([{ id: stored.id, sourceItemId: item.sourceItemId }]);
  });

  it("refuses a source id or item id outside the allowed form without sending a request", async () => {
    const before = requestLogOf(simulated).length;
    const result = await portOf(simulated).readWatchState(contextOf(simulated), "x' or srih_title ne '", ["PACK-ITEM-730001"]);
    expect(failureOf(result)).toBe("bad_data");
    expect(requestLogOf(simulated).length).toBe(before);
  });
});

describe("T-CALL-01 outside simulated mode (fr_001, nfr_001)", () => {
  it("all three operations are unavailable and send nothing", async () => {
    const port = portOf(sandbox);
    const before = requestLogOf(sandbox).length;
    const results = [
      await port.readWatchState(contextOf(sandbox), "SYS-013-feeds-mock", []),
      await port.upsertWatchItem(contextOf(sandbox), itemWrite()),
      await port.saveReadPosition(contextOf(sandbox), positionWrite()),
    ];
    expect(results.map(failureOf)).toEqual(["unavailable", "unavailable", "unavailable"]);
    expect(requestLogOf(sandbox).length).toBe(before);
  });
});
