// T003 part F (FR-010, FR-028; CR-F014-01 F): `ListQuery.whereIn` asks for the rows whose field is one of up to 100
// values, sent as the store's `In` operator. The register uses it to read the stakeholders on one page of owner
// assignments in one call. More than 100 values, or none, is refused `bad_data` before anything is sent.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { expectedViewers } from "../support/records-fixtures";
import { newId, seedRowsOf, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const people = seedRowsOf("contacts");
const seededIds = people.map((record) => record.mockSeedForm.contactid as string);

/** `count` values: every seeded person id, then new ids that match nothing. */
function valuesOf(count: number): string[] {
  return [...seededIds, ...Array.from({ length: Math.max(0, count - seededIds.length) }, newId)].slice(0, count);
}

/** A seeded user who may see some seeded people and not others, so the visibility rule is tested too. */
function userWhoSeesSome(): string {
  const everyone = new Set(people.flatMap(expectedViewers));
  const user = [...everyone].find((candidate) => people.some((record) => !expectedViewers(record).includes(candidate)));
  if (!user) throw new Error("Every seeded user sees every seeded person; the seed cannot test visibility.");
  return user;
}

describe("CR-F014-01 F whereIn", () => {
  it("fr_010 with 100 values it returns exactly the matching rows the user may see", async () => {
    const user = userWhoSeesSome();
    const listed = await harness.connector.listRecords(harness.as(user), "person", {
      whereIn: { field: "id", values: valuesOf(100) }, fields: ["familyName"], pageSize: 100,
    });
    expect(listed.status).toBe("success");
    if (listed.status !== "success") return;
    // The seed now holds more than 100 people (F-031 adds some), so only the first 100 are asked for.
    const asked = new Set(valuesOf(100));
    const expected = people.filter((record) => asked.has(record.mockSeedForm.contactid as string) && expectedViewers(record).includes(user)).map((record) => record.mockSeedForm.contactid).sort();
    expect(listed.value.records.map((record) => record.id).sort()).toEqual(expected);
  });

  it("fr_028 101 values, or none, are refused bad_data before anything is sent", async () => {
    for (const count of [101, 0]) {
      const listed = await harness.connector.listRecords(harness.as("SEED-USER-004"), "person", {
        whereIn: { field: "id", values: valuesOf(count) }, fields: ["familyName"],
      });
      expect(listed.status === "failure" && listed.error.category, String(count)).toBe("bad_data");
    }
    expect(harness.running.manager.status(harness.running.run.runId)?.requestLog ?? []).toHaveLength(0);
  });
});
