// F-041 T018: T-DCF-01 and T-DCF-02, what actually arrives at the product (FR-010; NFR-INT-07, IT-48; SC-002).
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import type { DataClass, OutboundRecord } from "../../packages/saas-domain/types";
import { seedPlants } from "../helpers/saas-seed-file";
import { seedSourceRecord, startSaasHarness, type SaasHarness } from "../helpers/saas-harness";

const CLASSES: DataClass[] = ["public", "general", "general-personal", "opinion", "sensitive", "restricted", "security", "prohibited"];
const customName = (dataClass: DataClass): string => `field${CLASSES.indexOf(dataClass)}`;

let harness: SaasHarness;
afterEach(async () => {
  await harness?.close();
});

const send = (record: OutboundRecord) => harness.connector.sendRecord(harness.context(), { sendRequestId: randomUUID(), record });
const arrived = () => harness.server.mock.receivedCalls(harness.server.runId);

function recordWithEveryClass(): OutboundRecord {
  return {
    title: "Invented title",
    date: "2026-12-01",
    linkedStakeholderRef: "GOV-001",
    customFields: CLASSES.map((dataClass) => ({ name: customName(dataClass), value: `value ${customName(dataClass)}` })),
    fieldClasses: Object.fromEntries(CLASSES.map((dataClass) => [customName(dataClass), dataClass])),
    source: { itemRef: "COM-001", scope: "network", sensitivity: "general", dataClass: "general" },
  };
}

describe("T-DCF-01 only approved fields arrive", () => {
  it.each([
    [["general"], ["general"]],
    [CLASSES, ["public", "general", "general-personal", "sensitive"]],
  ] as const)("under the list %j sends the title, the date and the %j custom fields", async (list, expected) => {
    harness = await startSaasHarness();
    harness.approve([...list]);

    const result = await send(recordWithEveryClass());

    expect(result).toMatchObject({ status: "success", value: { repeated: false } });
    const [call] = arrived();
    expect(call?.fields).toStrictEqual({
      subject: "Invented title",
      occursOn: "2026-12-01",
      customFields: expected.map((dataClass) => ({ name: customName(dataClass), value: `value ${customName(dataClass)}` })),
    });
    expect(call?.headerNames.sort()).toEqual(["accept", "connection", "content-length", "content-type", "host", "idempotency-key", "x-api-key", "x-request-id"]);
    // One line for each dropped field: the reference and each class that did not pass.
    const dropped = harness.diagnostics.filter((line) => (line as { event?: string }).event === "saas.field.dropped");
    expect(dropped).toHaveLength(1 + CLASSES.length - expected.length);
    expect(JSON.stringify(harness.diagnostics)).not.toContain("value field");
  });

  it("calls nothing while no class is approved", async () => {
    harness = await startSaasHarness();
    harness.approve([]);

    const result = await send(recordWithEveryClass());

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", ruleId: "no_class_approved" } });
    expect(arrived()).toEqual([]);
  });

  it("calls nothing for a value the product's contract cannot carry", async () => {
    harness = await startSaasHarness();

    const result = await send({ ...recordWithEveryClass(), title: "x".repeat(201) });

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "subject" } });
    expect(arrived()).toEqual([]);
  });
});

describe("T-DCF-02 the filter plants never arrive", () => {
  it("refuses each of the four plants, even with their classes on the test list", async () => {
    harness = await startSaasHarness();
    harness.approve(["general", "restricted", "opinion", "prohibited"]);
    expect(seedPlants()).toHaveLength(4);

    for (const plant of seedPlants()) {
      const record = seedSourceRecord(plant.itemId);
      if (record === "not_found") throw new Error(`${plant.itemId} is not in the seed`);
      expect(await send(record), plant.itemId).toMatchObject({ status: "failure", error: { ruleId: "no_field_passes" } });
    }
    expect(arrived()).toEqual([]);
  });
});
