// T011 (T-FLT for F-034's four CON-08 operations; FR-014, FR-016, FR-020): the five fault modes of the records mock
// on `countRecords(CountQuery)`, `markWeeklyActivity`, `createRecord` with an id and the 200-write change set.
// down, slow and throttled stop the call with the category the connector promises, and nothing is written. The
// other two modes (bad_data, duplicate) change the rows of a read page only, so a write or a count carries on.
// The slow delay and the Retry-After are shortened so the test is quick (as record-store-fault-reads.test.ts does).
import { afterEach, describe, expect, it } from "vitest";
import { createServiceCallContext, type ChangeSetWrite } from "../../connectors/record-store/port";
import { startRegisterStoreHarness, LEAD, newId, requestContextWith, twoHubUsers, type RegisterStoreHarness } from "../support/register-store-harness";

let harness: RegisterStoreHarness | undefined;
afterEach(async () => { await harness?.close(); harness = undefined; });

const typeFields = (index: number) => ({ code: `fault-${index}`, name: `Fault ${index}`, internalOnly: false, active: true });
const MARK = { weekStart: "2026-11-30", user: twoHubUsers()[0], mark: "held-business-role" } as const;

function operationsOf(started: RegisterStoreHarness) {
  const service = () => createServiceCallContext("BFF-SERVICE-IDENTITY", started.running.run.serviceToken, requestContextWith());
  const writes = (): ChangeSetWrite[] => Array.from({ length: 200 }, (_, index) => ({ action: "create", table: "interaction-type", id: newId(), fields: typeFields(index) }));
  return {
    count: () => started.connector.countRecords(service(), "weekly-activity", { where: { mark: "opened" } }),
    mark: () => started.connector.markWeeklyActivity(service(), MARK),
    create: () => started.connector.createRecord(started.as(LEAD), "interaction-type", typeFields(0), newId()),
    changeSet: () => started.connector.applyChangeSet(started.as(LEAD), writes()),
  };
}

const STOPPING = [
  { fault: "down", expected: "unavailable", mock: {}, settings: { backOffMilliseconds: 1 } },
  { fault: "slow", expected: "timeout", mock: { slowDelayMilliseconds: 600 }, settings: { attemptTimeoutMilliseconds: 150, backOffMilliseconds: 1, retryLimit: 1 } },
  { fault: "throttled", expected: "throttled", mock: { retryAfterSeconds: 30 }, settings: { callBudgetMilliseconds: 3000, backOffMilliseconds: 1 } },
] as const;

describe.each(STOPPING)("$fault mode stops each operation with $expected", ({ fault, expected, mock, settings }) => {
  it.each(["count", "mark", "create", "changeSet"] as const)(`fr_020 %s gives ${expected} and no value`, async (name) => {
    harness = await startRegisterStoreHarness(mock, settings);
    harness.running.setFault(fault);
    const result = await operationsOf(harness)[name]();
    expect(result.status).toBe("failure");
    expect(result.status === "failure" && result.error.category).toBe(expected);
    expect("value" in result).toBe(false);
  });

  it(`fr_021 leaves no usage mark behind after ${fault}`, async () => {
    const started = await startRegisterStoreHarness(mock, settings);
    harness = started;
    // The pack's seed holds marks of its own, so the count is taken before and after, and must not have moved.
    const heldCount = () => started.connector.countRecords(
      createServiceCallContext("BFF-SERVICE-IDENTITY", started.running.run.serviceToken, requestContextWith()), "weekly-activity", { where: { mark: "held-business-role" } });
    const before = await heldCount();
    started.running.setFault(fault);
    await operationsOf(started).mark();
    started.running.setFault("none");
    await new Promise((resolve) => setTimeout(resolve, 800)); // let a slow reply finish before looking
    const count = await operationsOf(started).count();
    const held = await heldCount();
    expect(count.status).toBe("success");
    expect(before.status).toBe("success");
    expect(held.status === "success" && held.value).toBe(before.status === "success" ? before.value : -1);
  });
});

describe("bad_data and duplicate", () => {
  it("fr_020 duplicate changes read pages only: a count, a mark, a create and a change set still succeed", async () => {
    harness = await startRegisterStoreHarness();
    harness.running.setFault("duplicate");
    const operations = operationsOf(harness);
    for (const name of ["count", "mark", "create", "changeSet"] as const) {
      const result = await operations[name]();
      expect(result.status, name).toBe("success");
    }
  });

  it("fr_020 bad_data: a count, a mark and a create still succeed, and a change set whose reply is malformed gives bad_data with no value", async () => {
    harness = await startRegisterStoreHarness();
    harness.running.setFault("bad_data");
    const operations = operationsOf(harness);
    for (const name of ["count", "mark", "create"] as const) {
      expect((await operations[name]()).status, name).toBe("success");
    }
    const changeSet = await operations.changeSet();
    expect(changeSet.status === "failure" && changeSet.error.category).toBe("bad_data");
    expect("value" in changeSet).toBe(false);
  });
});
