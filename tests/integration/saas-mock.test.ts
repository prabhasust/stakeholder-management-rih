// F-041 T008: T-MCK-02, T-MCK-05, T-MCK-06, T-SEED-02, T-SEED-04 and T-CTR-01 for mock replies (FR-016, FR-019, FR-022;
// SIM-MCK-01, SIM-MCK-02, SIM-MCK-04, SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-15, SIM-MCK-16, SIM-MCK-17,
// SYN-SEED-04, SYN-TIM-01). Rule SM-07, a repeated idempotency key, is here too.
import { afterEach, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { seedFolderWith, startSaasMock, type SaasMockHarness } from "../helpers/saas-mock-harness";
import { seedRecords } from "../helpers/saas-seed-file";

const contract = loadOpenApiContract("specs/041-saas-product-connector/contracts/saas-product.openapi.yaml");
let harness: SaasMockHarness | undefined;

afterEach(async () => {
  await harness?.close();
  harness = undefined;
});

interface Page {
  records: Array<{ id: string; subject: string; occursOn: string; contactRef: string; modifiedAt: string }>;
  nextCursor: string | null;
}

describe("T-MCK-02 the mock serves the contract and says what it is", () => {
  it("states its version, what it copies, its rules and what it leaves out", async () => {
    harness = await startSaasMock();
    const description = harness.mock.describe();

    expect(description.mockVersion).toBe("saas-mock 1.0.0");
    expect(description.copies).toContain("generic stand-in, no named product");
    expect(description.rules.map((rule) => rule.id)).toEqual(
      ["SM-01", "SM-02", "SM-03", "SM-04", "SM-05", "SM-06", "SM-07", "SM-08", "SM-09"],
    );
    expect(description.leftOut.length).toBeGreaterThan(0);
  });

  it("serves both operations with replies the contract accepts (T-CTR-01)", async () => {
    harness = await startSaasMock();

    const page = await harness.readPage();
    const created = await harness.offer({ subject: "Invented subject", occursOn: "2026-12-01" });
    const refused = await harness.call("/saas/records?changedSince=2000-01-01T00:00:00Z", { headers: {} });
    const bad = await harness.offer({ subject: "Invented subject", contactRef: "GOV-001" });

    expect([page.status, created.status, refused.status, bad.status]).toEqual([200, 201, 401, 400]);
    expect(contract.validate("RecordPage", page.json())).toEqual([]);
    expect(contract.validate("RecordCreated", created.json())).toEqual([]);
    expect(contract.validate("ProductError", refused.json())).toEqual([]);
    expect(contract.validate("ProductError", bad.json())).toEqual([]);
  });

  it("returns every seeded record once, page by page", async () => {
    harness = await startSaasMock();
    const ids: string[] = [];
    let cursor: string | null = "";

    while (cursor !== null) {
      const next: string = cursor ? `&cursor=${cursor}` : "";
      const page = (await harness.readPage(`changedSince=2000-01-01T00:00:00Z&pageSize=7${next}`)).json() as Page;
      ids.push(...page.records.map((record) => record.id));
      cursor = page.nextCursor;
    }

    expect(ids.sort()).toEqual(seedRecords().map((record) => record.mockSeedForm.productId).sort());
  });

  it("gives every field of the contract a data class (T-CTR-01)", () => {
    const unclassed: string[] = [];
    for (const [schemaName, schema] of Object.entries(contract.document.components.schemas)) {
      const properties = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;
      for (const [name, property] of Object.entries(properties)) {
        // A list of records takes its classes from the record's own fields.
        if (name !== "records" && property["x-data-class"] === undefined) unclassed.push(`${schemaName}.${name}`);
      }
    }

    expect(unclassed).toEqual([]);
  });

  it("answers a repeated Idempotency-Key with 200 and the first id, and creates nothing (SM-07)", async () => {
    harness = await startSaasMock();
    const key = "0d6f3b1c-2f0a-4b7e-9d0c-9a1f2b3c4d5e";

    const first = await harness.offer({ subject: "Invented subject" }, key);
    const second = await harness.offer({ subject: "Invented subject" }, key);

    expect([first.status, second.status]).toEqual([201, 200]);
    expect(second.json()).toEqual(first.json());
    expect(harness.mock.offeredRecords(harness.runId)).toHaveLength(1);
  });
});

describe("T-MCK-05 reset returns the seed state", () => {
  it("empties the offers, the request log, the received-fields record and the counts", async () => {
    harness = await startSaasMock();
    await harness.offer({ subject: "Invented subject" });
    await harness.readPage();
    const before = harness.mock.statusView(harness.runId);

    expect(before).toMatchObject({ offersReceived: 1, refusedCalls: 0, recordCount: seedRecords().length });
    expect(harness.manager.status(harness.runId)?.requestLog?.length).toBe(2);
    expect(harness.mock.receivedCalls(harness.runId)).toHaveLength(2);

    expect(harness.mock.resetRun(harness.runId)).toBe(true);

    expect(harness.mock.statusView(harness.runId)).toMatchObject({ offersReceived: 0, refusedCalls: 0 });
    expect(harness.mock.offeredRecords(harness.runId)).toEqual([]);
    expect(harness.manager.status(harness.runId)?.requestLog).toEqual([]);
    expect(harness.mock.receivedCalls(harness.runId)).toEqual([]);
  });

  it("keeps field values out of the status view", async () => {
    harness = await startSaasMock();
    await harness.offer({ subject: "A distinctive invented subject" });

    expect(JSON.stringify(harness.mock.statusView(harness.runId))).not.toContain("distinctive");
  });
});

describe("T-MCK-06 every call is in the received-fields record", () => {
  it("records an accepted call, a 401 and a 403 with every field each carried", async () => {
    harness = await startSaasMock();
    const plantTitle = harness.mock.protectedTitles(harness.runId)[0]!;
    await harness.offer({ subject: "Invented subject", customFields: [{ name: "colour", value: "teal" }] });
    await harness.call("/saas/records", { method: "POST", headers: { "x-api-key": "test-only-wrong-key", "content-type": "application/json" }, body: { subject: "Refused one" } });
    const forbidden = await harness.offer({ subject: plantTitle });

    const calls = harness.mock.receivedCalls(harness.runId);

    expect(forbidden.status).toBe(403);
    expect(calls.map((call) => call.status)).toEqual([201, 401, 403]);
    expect(calls[0]).toMatchObject({ method: "POST", path: "/saas/records", fields: { subject: "Invented subject", customFields: [{ name: "colour", value: "teal" }] } });
    expect(calls[1]?.fields).toEqual({ subject: "Refused one" });
    expect(calls[2]?.fields).toEqual({ subject: plantTitle });
    expect(calls[0]?.headerNames).toContain("x-api-key");
    expect(JSON.stringify(calls)).not.toContain("test-only-saas-service-key");
  });
});

describe("T-SEED-02 and T-SEED-04 the seed", () => {
  it("is refused when built from another pack version", async () => {
    const seedsFolder = seedFolderWith((seed) => { seed.packVersion = "0.0.1"; });

    await expect(startSaasMock({ seedsFolder })).rejects.toThrow(/pack version/);
  });

  it("has its offsets re-based to the simulation's start time", async () => {
    const simulationNow = new Date("2030-03-15T12:00:00.000Z");
    harness = await startSaasMock({}, { simulationNow });
    const seeded = seedRecords()[0]!.mockSeedForm;

    const record = ((await harness.readPage()).json() as Page).records.find((candidate) => candidate.id === seeded.productId);

    expect(record?.modifiedAt).toBe(new Date(simulationNow.getTime() + Number(seeded.changedAtOffsetMinutes) * 60_000).toISOString());
    expect(record?.occursOn).toBe(new Date(simulationNow.getTime() + Number(seeded.dateOffset) * 86_400_000).toISOString().slice(0, 10));
  });
});
