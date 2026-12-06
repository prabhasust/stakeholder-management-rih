// The connector's record operations against the records mock (T-OPS-01, T-OPS-02, T-OPS-05, T-OPS-10; FR-002, FR-014, SIM-CON-01).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadRecordsSeed } from "../support/records-fixtures";
import { sample, uniqueKeyword } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const NETWORK_USER = "SEED-USER-001";
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

function expectSuccess<T>(result: { status: string; value?: T }): T {
  expect(result.status).toBe("success");
  return (result as { value: T }).value;
}

describe("T-OPS-01 a Network user creates an interaction and reads it back", () => {
  it("returns the scope, sensitivity and fields that were sent", async () => {
    const context = harness.as(NETWORK_USER);
    const created = expectSuccess(await harness.connector.createRecord(context, "interaction", sample.interaction({ subject: "Briefing on a synthetic matter" })));
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(created.version).toBeTruthy();

    const read = expectSuccess(await harness.connector.readRecord(context, "interaction", created.id, ["subject", "scope", "sensitivity", "interactionType", "status"]));
    expect(read).toMatchObject({ id: created.id, subject: "Briefing on a synthetic matter", scope: "network", sensitivity: "general", interactionType: "meeting", status: "draft", version: created.version });
  });
});

describe("T-OPS-02 listing with a filter, a field choice and a page size", () => {
  it("gives 3 pages and 25 distinct rows of only the chosen fields for pageSize 10 over 25 rows", async () => {
    const context = harness.as(NETWORK_USER);
    const marker = uniqueKeyword("paging");
    for (let index = 0; index < 25; index += 1) {
      expectSuccess(await harness.connector.createRecord(context, "interaction", sample.interaction({ subject: `Paged ${index}`, sourceType: marker })));
    }

    const pages: string[][] = [];
    let cursor: string | undefined;
    do {
      const page = expectSuccess(await harness.connector.listRecords(context, "interaction", { where: { sourceType: marker }, fields: ["subject"], pageSize: 10, cursor }));
      for (const record of page.records) expect(Object.keys(record).sort()).toEqual(["id", "subject", "version"]);
      pages.push(page.records.map((record) => record.id as string));
      cursor = page.nextCursor;
    } while (cursor);

    expect(pages.map((ids) => ids.length)).toEqual([10, 10, 5]);
    expect(new Set(pages.flat()).size).toBe(25);
  });
});

describe("T-OPS-05 associating the same topic twice leaves one association", () => {
  it("makes one association", async () => {
    const context = harness.as(NETWORK_USER);
    const created = expectSuccess(await harness.connector.createRecord(context, "interaction", sample.interaction()));
    const topicId = randomUUID();
    expectSuccess(await harness.connector.associate(context, "interaction", created.id, "topics", topicId));
    expectSuccess(await harness.connector.associate(context, "interaction", created.id, "topics", topicId));
    expect(harness.running.mock.associationCount(harness.running.run.runId, created.id, "srih_interaction_topic")).toBe(1);
  });
});

describe("T-OPS-10 several links are several calls, each with its own result", () => {
  // The refusal of the second call comes from RS-04 (the role's side must match the person's type), built in T066.
  const seed = loadRecordsSeed().records;
  const personId = seed.find((record) => record.mockSeedForm["@srih.entitySet"] === "contacts" && record.mockSeedForm.srih_persontype === "external" && record.scope === "network" && record.sensitivity === "general")?.mockSeedForm.contactid as string;
  const roleOf = (side: string) => seed.find((record) => record.mockSeedForm["@srih.entitySet"] === "srih_roles" && record.mockSeedForm.srih_side === side)?.mockSeedForm.srih_roleid as string;

  it("saves the first and third link, refuses the second, and rolls nothing back", async () => {
    const context = harness.as("SEED-USER-004");
    const interaction = expectSuccess(await harness.connector.createRecord(context, "interaction", sample.interaction()));
    const link = (role: string) => ({
      person: personId, artefact: `interaction:${interaction.id}`, role, roleSource: "user", scope: "network", sensitivity: "general",
    });

    const first = await harness.connector.createRecord(context, "link", link(roleOf("stakeholder")));
    const second = await harness.connector.createRecord(context, "link", link(roleOf("client")));
    const third = await harness.connector.createRecord(context, "link", link(roleOf("stakeholder")));

    expect(first.status).toBe("success");
    expect(second.status === "failure" && second.error).toMatchObject({ category: "bad_data", ruleId: "RS-04", fieldName: "role" });
    expect(third.status).toBe("success");
    const saved = expectSuccess(await harness.connector.listRecords(context, "link", { where: { artefact: interaction.id }, fields: ["role"] }));
    expect(saved.records).toHaveLength(2);
  });
});
