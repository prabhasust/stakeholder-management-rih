// Access through the connector: each access plant is returned to the user who may see it and to no one else, a hidden
// record is indistinguishable from a missing one, opinion fields are empty without the profile, and the search
// count never counts hidden records (T-ACC-01, T-ACC-02, T-ACC-03, T-ACC-05, T-ACC-06; FR-024, FR-029, NFR-PRV-04,
// NFR-RF-01, FS-ACC-03 to FS-ACC-05; SC-001, SC-003).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tableOfEntitySet, vendorColumnOf } from "../../connectors/record-store/mapping";
import type { TableName } from "../../packages/canonical-model/types";
import { listSeededUsers } from "../../mocks/shared/persona";
import { entitySetOf, loadRecordsSeed, recordsAccessPlants, type SeedRecord } from "../support/records-fixtures";
import { createConfirmedInteraction } from "../support/records-confirmed-interaction";
import { sample, uniqueKeyword } from "../support/records-samples";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
const WITHOUT_PROFILE = "SEED-USER-005";
const NETWORK_USER = "SEED-USER-001";
const USERS = listSeededUsers().map((user) => user.personaId);
// The one text field a keyword search finds each searchable kind by.
const SEARCH_FIELD: Partial<Record<TableName, string>> = {
  interaction: "subject", commitment: "title", issue: "title", risk: "title", position: "title", organisation: "name", person: "familyName",
};

interface KeyEntry { itemId: string; connectorTests?: Array<{ testId: string; personaId: string; expected: string }> }
const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as KeyEntry[];
const seed = loadRecordsSeed();

let harness: ConnectorHarness;
let direct: RunningRecordsMock;
beforeAll(async () => {
  harness = await startConnectorHarness();
  direct = await startRecordsMock();
});
afterAll(async () => { await harness.close(); await direct.close(); });

const tableOf = (record: SeedRecord): TableName => tableOfEntitySet(entitySetOf(record));
const idOf = (record: SeedRecord): string => record.mockSeedForm[vendorColumnOf(tableOf(record), "id") as string] as string;
const expectedFor = (itemId: string, personaId: string): string | undefined =>
  answerKey.find((entry) => entry.itemId === itemId)?.connectorTests?.find((test) => test.testId === "T-ACC-04" && test.personaId === personaId)?.expected;

function ok<T>(result: { status: string; value?: T }): T {
  expect(result.status).toBe("success");
  return (result as { value: T }).value;
}

describe("T-ACC-01 each access plant is returned to the user who may see it and to no one else", () => {
  const plants = recordsAccessPlants();

  it("has the pack's CON-08 access plants in the seed", () => {
    expect(plants.length).toBeGreaterThan(0);
    for (const plant of plants) expect(seed.records.some((record) => record.itemId === plant.itemId), plant.itemId).toBe(true);
  });

  for (const plant of plants) {
    it(`${plant.itemId}: read, list and search agree with the answer key for every seeded user`, async () => {
      const record = seed.records.find((candidate) => candidate.itemId === plant.itemId)!;
      const table = tableOf(record);
      const id = idOf(record);
      for (const personaId of USERS) {
        const expected = expectedFor(plant.itemId, personaId);
        expect(expected, `${plant.itemId} has an answer for ${personaId}`).toMatch(/^(returned|not-returned)$/);
        const context = harness.as(personaId);

        const read = await harness.connector.readRecord(context, table, id, ["scope", "sensitivity"]);
        const list = ok(await harness.connector.listRecords(context, table, { where: { id }, fields: ["scope"], pageSize: 1 }));
        expect(read.status === "success", `${plant.itemId} read by ${personaId}`).toBe(expected === "returned");
        expect(list.records.length === 1, `${plant.itemId} listed for ${personaId}`).toBe(expected === "returned");
        if (read.status === "failure") expect(read.error.category).toBe("not_found");

        const searchField = SEARCH_FIELD[table];
        if (searchField && !record.mockSeedForm.statecode) {
          const permitted = harness.as(EXECUTIVE);
          const shown = ok(await harness.connector.readRecord(permitted, table, id, [searchField]))[searchField] as string;
          const found = ok(await harness.connector.searchRecords(context, shown));
          expect(found.hits.some((hit) => hit.id === id), `${plant.itemId} searched by ${personaId}`).toBe(expected === "returned");
        }
      }
    });
  }
});

describe("T-ACC-02 RS-09 a record the user may not clear is 404, with the same body as a missing id", () => {
  it("gives the same reply for a restricted record and for an id that does not exist", async () => {
    const restricted = seed.records.find((record) => entitySetOf(record) === "srih_interactions" && record.sensitivity === "restricted" && record.scope === "network")!;
    const hidden = await direct.call(WITHOUT_PROFILE, "GET", `${API}/srih_interactions(${restricted.mockSeedForm.srih_interactionid})?$select=srih_subject`);
    const missing = await direct.call(WITHOUT_PROFILE, "GET", `${API}/srih_interactions(${randomUUID()})?$select=srih_subject`);
    expect(hidden.status).toBe(404);
    expect(hidden.body).toEqual(missing.body);

    const viaConnector = await harness.connector.readRecord(harness.as(WITHOUT_PROFILE), "interaction", restricted.mockSeedForm.srih_interactionid as string, ["subject"]);
    expect(viaConnector.status === "failure" && viaConnector.error.category).toBe("not_found");
  });
});

describe("T-ACC-03 opinion fields are empty without the column profile and are never searched", () => {
  it("returns notes as null to the user without the profile, and the text to a user with it", async () => {
    const keyword = uniqueKeyword("view");
    const created = await createConfirmedInteraction(harness, harness.as(EXECUTIVE), { subject: "Opinion subject", notes: `${keyword} private view` }); // confirmed: RS-20 hides a draft from other users
    const without = ok(await harness.connector.readRecord(harness.as(WITHOUT_PROFILE), "interaction", created.id, ["subject", "notes"]));
    expect(without).toMatchObject({ subject: "Opinion subject", notes: null });
    const withProfile = ok(await harness.connector.readRecord(harness.as(NETWORK_USER), "interaction", created.id, ["subject", "notes"]));
    expect(withProfile.notes).toBe(`${keyword} private view`);

    for (const personaId of [WITHOUT_PROFILE, NETWORK_USER, EXECUTIVE]) {
      expect(ok(await harness.connector.searchRecords(harness.as(personaId), keyword)).hits).toEqual([]);
    }
  });
});

describe("T-ACC-05 the change history of a hidden record equals that of a missing one", () => {
  it("gives not_found for both and never an empty list", async () => {
    const created = ok(await harness.connector.createRecord(harness.as(EXECUTIVE), "interaction", sample.interaction({ scope: "retail-facing" })));
    const hidden = await harness.connector.readChangeHistory(harness.as(NETWORK_USER), "interaction", created.id);
    const missing = await harness.connector.readChangeHistory(harness.as(NETWORK_USER), "interaction", randomUUID());
    expect(hidden.status === "failure" && hidden.error.category).toBe("not_found");
    expect(missing.status === "failure" && missing.error.category).toBe("not_found");
    expect(hidden.status === "failure" && missing.status === "failure" && { ...hidden.error }).toEqual({ ...(missing.status === "failure" ? missing.error : {}) });
  });
});

describe("T-ACC-06 the search count equals the visible hits and does not rise for hidden records", () => {
  it("counts only what the user may see", async () => {
    const keyword = uniqueKeyword("count");
    const executive = harness.as(EXECUTIVE);
    ok(await harness.connector.createRecord(executive, "risk", sample.risk({ title: `${keyword} visible` })));
    const before = ok(await harness.connector.searchRecords(harness.as(NETWORK_USER), keyword, { count: true }));
    expect(before.count).toBe(before.hits.length);
    expect(before.count).toBe(1);

    for (let index = 0; index < 5; index += 1) {
      ok(await harness.connector.createRecord(executive, "risk", sample.risk({ title: `${keyword} hidden ${index}`, scope: "retail-facing" })));
      ok(await harness.connector.createRecord(executive, "risk", sample.risk({ title: `${keyword} restricted ${index}`, sensitivity: "restricted" })));
    }
    const after = ok(await harness.connector.searchRecords(harness.as(NETWORK_USER), keyword, { count: true }));
    expect(after.count).toBe(1);
    expect(after.hits).toHaveLength(1);
  });
});
