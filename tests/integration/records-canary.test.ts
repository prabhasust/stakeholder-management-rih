// Canary phrases never reach a user outside their scope or clearance (T-CAN-01; SC-002).
// FR-038, FR-029, SIM-DAT-06. Run against the mock directly with mock tokens.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listSeededUsers } from "../../mocks/shared/persona";
import { entitySetOf, expectedViewers, loadRecordsSeed, type SeedRecord } from "../support/records-fixtures";
import { API, SEARCH, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";

const CANARY = /CANARY-N2-[A-Z0-9-]+/;
const SEARCHABLE_TABLES = ["srih_interaction", "srih_commitment", "srih_issue", "srih_risk", "contact", "account", "srih_position", "srih_positionversion"];

const seed = loadRecordsSeed();
const canaryRecords = seed.records.filter((record) => record.sensitivity === "restricted" && CANARY.test(JSON.stringify(record.mockSeedForm)));
const users = listSeededUsers().map((user) => user.personaId);

function idOf(record: SeedRecord): string {
  const form = record.mockSeedForm;
  const idColumn = Object.keys(form).find((column) => /^(accountid|contactid|srih_[a-z]+id)$/.test(column));
  return form[idColumn!] as string;
}

let running: RunningRecordsMock;
beforeAll(async () => { running = await startRecordsMock(); });
afterAll(async () => { await running.close(); });

describe("T-CAN-01 the canaries are there before any user is checked", () => {
  it("holds at least one canary for each of 6 kinds in each of 2 scopes (N2)", () => {
    expect(canaryRecords.length).toBeGreaterThanOrEqual(12);
  });
});

describe("T-CAN-01 no canary phrase reaches a user who may not see it", () => {
  it("finds no canary by read, by search or on a link for any user outside the permitted viewers", async () => {
    for (const record of canaryRecords) {
      const phrase = JSON.stringify(record.mockSeedForm).match(CANARY)![0];
      const outsiders = users.filter((user) => !expectedViewers(record).includes(user));
      expect(outsiders.length, record.itemId).toBeGreaterThan(0);

      for (const user of outsiders) {
        const read = await running.call(user, "GET", `${API}/${entitySetOf(record)}(${idOf(record)})?$select=${Object.keys(record.mockSeedForm).filter((column) => column !== "@srih.entitySet" && !column.startsWith("_")).join(",")}`);
        expect(read.status, `${record.itemId} read by ${user}`).toBe(404);
        expect(JSON.stringify(read.body)).not.toContain(phrase);

        const search = await running.call(user, "POST", SEARCH, { body: { search: phrase, entities: JSON.stringify(SEARCHABLE_TABLES), count: true } });
        expect(search.status).toBe(200);
        expect(JSON.stringify(search.body), `${record.itemId} searched by ${user}`).not.toContain(phrase);
        expect(search.body.Value).toEqual([]);
        expect(search.body.Count).toBe(0);
      }
    }
  });

  it("returns the link of a canary-bearing artefact to no user who may not see the artefact", async () => {
    const canaryIds = new Map(canaryRecords.map((record) => [idOf(record), record]));
    const links = seed.records.filter((record) => entitySetOf(record) === "srih_links" && canaryIds.has(record.mockSeedForm._srih_artefact_value as string));
    expect(links.length).toBeGreaterThan(0);

    for (const link of links) {
      const artefact = canaryIds.get(link.mockSeedForm._srih_artefact_value as string)!;
      for (const user of users.filter((candidate) => !expectedViewers(artefact).includes(candidate))) {
        const read = await running.call(user, "GET", `${API}/srih_links(${idOf(link)})?$select=srih_linktype`);
        expect(read.status, `${link.itemId} read by ${user}`).toBe(404);
        const list = await running.call(user, "GET", `${API}/srih_links?$select=srih_linktype&$filter=_srih_artefact_value eq ${link.mockSeedForm._srih_artefact_value}`);
        expect(list.status).toBe(200);
        expect(list.body.value).toEqual([]);
      }
    }
  });

  it("still returns a canary to a user who may see it, so the checks above are not vacuous", async () => {
    const record = canaryRecords[0];
    const phrase = JSON.stringify(record.mockSeedForm).match(CANARY)![0];
    const search = await running.call(expectedViewers(record)[0], "POST", SEARCH, { body: { search: phrase, entities: JSON.stringify(SEARCHABLE_TABLES) } });
    expect(search.status).toBe(200);
    expect(search.body.Value.length).toBeGreaterThan(0);
  });
});
