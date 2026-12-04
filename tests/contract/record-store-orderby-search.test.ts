// T005 (TS-35 connector part; FR-010, FR-012, FR-031; CR-F013-01): CON-08 asks the store to sort a list by one
// canonical field with the id ascending as the tie-breaker, and to search one table returning the fields asked for.
// Run against the records mock over loopback, as F-005's connector tests are.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { WebApiRequest } from "../../connectors/record-store/web-api-client";
import { RecordStoreConnector, type WebApiSender } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import type { StoredRecord } from "../../connectors/record-store/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const holder = key.seededHubUsers.find((user) => user.holdsColumnProfile && user.scopes.join() === "network")!;
const nonHolder = key.seededHubUsers.find((user) => !user.holdsColumnProfile && user.roles.length > 0 && user.scopes.join() === "network")!;

/** A sender that records what it would send and answers with an empty page; nothing leaves the process. */
function recordingSender(): { sender: WebApiSender; sent: WebApiRequest[] } {
  const sent: WebApiRequest[] = [];
  const sender: WebApiSender = {
    originText: "https://records.invalid",
    send: async (request) => {
      sent.push(request);
      return { status: 200, headers: {}, body: { value: [] } };
    },
  };
  return { sender, sent };
}

let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

describe("TS-35 orderBy on CON-08 listRecords", () => {
  it("fr_010 sends $orderby with the column and direction, then the id column ascending", async () => {
    const { sender, sent } = recordingSender();
    const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: "https://records.invalid" }, undefined, sender);
    const context = { identity: { kind: "signed-in" as const, reference: "SEED-USER-001" }, userToken: "test-only-user-token", requestContext: createRequestContext() };
    await connector.listRecords(context, "interaction", { fields: ["subject"], orderBy: { field: "subject", direction: "desc" }, pageSize: 5 });
    expect(sent[0].query?.$orderby).toBe("srih_subject desc,srih_interactionid asc");
  });

  it("fr_010 two sorted pages hold no record twice, and they are in the field's order", async () => {
    const pages: StoredRecord[][] = [];
    let cursor: string | undefined;
    do {
      const result = await harness.connector.listRecords(harness.as(holder.hubUserId), "interaction", {
        fields: ["subject"], orderBy: { field: "subject", direction: "asc" }, pageSize: 10, cursor,
      });
      expect(result.status).toBe("success");
      if (result.status !== "success") return;
      pages.push(result.value.records);
      cursor = result.value.nextCursor;
    } while (cursor && pages.length < 2);
    expect(pages.length).toBe(2);
    const ids = pages.flat().map((record) => record.id);
    expect(new Set(ids).size).toBe(ids.length);
    const subjects = pages.flat().map((record) => String(record.subject ?? "").toLowerCase());
    expect(subjects).toEqual([...subjects].sort());
  });

  it("fr_010 a sort on a field hidden from the caller is refused bad_data naming the field", async () => {
    const result = await harness.connector.listRecords(harness.as(nonHolder.hubUserId), "interaction", {
      fields: ["subject"], orderBy: { field: "sentiment", direction: "asc" },
    });
    expect(result.status).toBe("failure");
    if (result.status === "failure") {
      expect(result.error.category).toBe("bad_data");
      expect(result.error.fieldName).toBe("sentiment");
    }
  });

  it("fr_010 a sort on a field the table does not have is refused bad_data before anything is sent", async () => {
    const { sender, sent } = recordingSender();
    const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: "https://records.invalid" }, undefined, sender);
    const context = { identity: { kind: "signed-in" as const, reference: "SEED-USER-001" }, userToken: "test-only-user-token", requestContext: createRequestContext() };
    const result = await connector.listRecords(context, "interaction", { orderBy: { field: "noSuchField", direction: "asc" } });
    expect(result.status).toBe("failure");
    if (result.status === "failure") expect(result.error).toMatchObject({ category: "bad_data", fieldName: "orderBy" });
    expect(sent).toEqual([]);
  });
});

describe("TS-35 tables and fields on CON-08 searchRecords", () => {
  it("fr_012 search with tables and fields returns hits of that table with those fields only", async () => {
    const result = await harness.connector.searchRecords(harness.as(holder.hubUserId), "a", { tables: ["interaction"], fields: ["subject", "occurredAt"] });
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.hits.length).toBeGreaterThan(0);
    for (const hit of result.value.hits) {
      expect(hit.table).toBe("interaction");
      expect(Object.keys(hit.fields ?? {}).sort()).toEqual(["occurredAt", "subject"]);
    }
  });

  it("fr_012 a hidden field asked for is null for a user without the column profile", async () => {
    const result = await harness.connector.searchRecords(harness.as(nonHolder.hubUserId), "a", { tables: ["interaction"], fields: ["subject", "sentiment"] });
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.hits.length).toBeGreaterThan(0);
    for (const hit of result.value.hits) expect(hit.fields?.sentiment).toBeNull();
  });

  it("fr_031 a search without tables or fields is as before: every searched table, no fields", async () => {
    const result = await harness.connector.searchRecords(harness.as(holder.hubUserId), "a");
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    for (const hit of result.value.hits) expect(hit.fields).toBeUndefined();
  });
});
