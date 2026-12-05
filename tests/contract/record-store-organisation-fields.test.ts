// T003 part D (FR-021, FR-025; CR-F014-01 D): an organisation now holds `source`, `verified`, `earlierName` and
// `nameChangedOn`, like a person. Each round-trips through CON-08 and the records mock, and a seeded organisation
// written before pack 2.6.0 (with none of the four) reads as confirmed with no earlier name.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  canonicalFieldsOf, LEAD, seededOrganisation, seedRowsOf, startRegisterStoreHarness, type RegisterStoreHarness,
} from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const NEW_FIELDS = ["source", "verified", "earlierName", "nameChangedOn"];

describe("CR-F014-01 D the four organisation fields round-trip", () => {
  it("fr_025 an unverified organisation from an import keeps source, verified, earlierName and nameChangedOn", async () => {
    const seeded = canonicalFieldsOf("organisation", seededOrganisation());
    const fields = {
      name: `${String(seeded.name)} (imported copy)`, scope: seeded.scope, sensitivity: seeded.sensitivity, responsiblePerson: seeded.responsiblePerson,
      source: "import", verified: false, earlierName: String(seeded.name), nameChangedOn: "2026-11-30",
    };
    const created = await harness.connector.createRecord(harness.as(LEAD), "organisation", fields);
    expect(created.status).toBe("success");
    if (created.status !== "success") return;

    const read = await harness.connector.readRecord(harness.as(LEAD), "organisation", created.value.id, ["name", ...NEW_FIELDS]);
    expect(read.status).toBe("success");
    expect(read.status === "success" && read.value).toMatchObject({
      source: "import", verified: false, earlierName: String(seeded.name), nameChangedOn: "2026-11-30",
    });
  });

  it("fr_021 a seeded organisation without the four fields reads verified true and no earlier name", async () => {
    const older = seedRowsOf("accounts").find((record) => record.mockSeedForm.srih_verified === undefined && record.scope === "network");
    expect(older, "the records seed holds an organisation written before the four fields").toBeDefined();
    const id = older?.mockSeedForm.accountid as string;

    const read = await harness.connector.readRecord(harness.as(LEAD), "organisation", id, ["name", ...NEW_FIELDS]);
    expect(read.status).toBe("success");
    if (read.status !== "success") return;
    expect(read.value.verified).toBe(true);
    expect(read.value.earlierName ?? null).toBeNull();
    expect(read.value.nameChangedOn ?? null).toBeNull();
  });
});
