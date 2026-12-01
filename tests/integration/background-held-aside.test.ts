// T066 (tag stand-in:F-008): an item that keeps failing is held aside with one support alert
// (FR-005, NFR-002, D-Q1, D-Q6, SC-002, T-06, TS-09).
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { loadContractFile, schemaFromContract, validateAgainstSchema } from "../support/contract-shape";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { fixedItems, holdOneItemAside, itemsOf, runNow } from "../support/background-helpers";

const contract = loadContractFile("contracts/background/job-control.openapi.yaml");
const catalogue = (name: string): { dataClasses: string[] } => JSON.parse(readFileSync(`tests/fixtures/${name}`, "utf8")) as { dataClasses: string[] };

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("held-aside items and the support alert", () => {
  it("lists the held-aside item with scope and sensitivity, and sends exactly one alert of five fields", async () => {
    harness = await startServiceHarness({
      items: fixedItems(1),
      systemAcceptsGeneral: catalogue("sys-011-catalogue-with-general.json").dataClasses.includes("general"),
    });
    const held = await holdOneItemAside(harness);
    expect(held).toMatchObject({ state: "held-aside", lastFailureCategory: "throttled" });

    const list = await harness.call("GET", "/v1/held-aside-items", { bearer: harness.bearer.administrator });
    expect(list.status).toBe(200);
    const page = list.body as { items: Array<Record<string, unknown>> };
    expect(validateAgainstSchema(schemaFromContract(contract, "HeldAsideItemPage"), page, contract)).toEqual([]);
    expect(page.items[0]).toMatchObject({ itemRef: held.itemRef, state: "held-aside", scope: "synthetic:general", sensitivity: "general", failureCategory: "throttled" });
    expect(JSON.stringify(page)).not.toContain("recipients");

    expect(harness.con13.received).toHaveLength(1);
    expect(Object.keys(harness.con13.received[0]).sort()).toEqual(["alertId", "failureCategory", "jobId", "occurredAt", "runId"]);
    await harness.service.alerts.flush();
    await runNow(harness); // another run over the held-aside item gives no second alert
    expect(harness.con13.received).toHaveLength(1);
  });

  it("keeps an alert that CON-13 refuses in the outbox and sends it once when CON-13 accepts, under the same alertId", async () => {
    harness = await startServiceHarness({ items: fixedItems(1), systemAcceptsGeneral: true });
    harness.con13.setDown(true);
    await holdOneItemAside(harness);
    expect(harness.con13.received).toHaveLength(0);
    expect(harness.service.alerts.pendingCount()).toBe(1);
    expect(harness.service.alerts.readiness()).toBe("circuit-open");

    harness.con13.setDown(false);
    await harness.service.alerts.flush();
    await harness.service.alerts.flush();
    expect(harness.con13.received).toHaveLength(1);
    expect(harness.con13.calls.every((call) => call.alertId === harness?.con13.received[0].alertId)).toBe(true);
    expect(harness.service.alerts.pendingCount()).toBe(0);
  });

  it("refuses the alert while SYS-011 does not list general, and keeps it in the outbox", async () => {
    harness = await startServiceHarness({
      items: fixedItems(1),
      systemAcceptsGeneral: catalogue("sys-011-catalogue-without-general.json").dataClasses.includes("general"),
    });
    await holdOneItemAside(harness);
    expect(harness.con13.received).toHaveLength(0);
    expect(harness.service.alerts.pendingCount()).toBe(1);
    expect((await itemsOf(harness))[0].state).toBe("held-aside");
  });
});
