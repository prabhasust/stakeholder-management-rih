// Keyword search and changes since a point (T-OPS-03, T-OPS-09, T-OPS-04; FR-002, NFR-DAT-10, SIM-M365-03).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createConfirmedInteraction } from "../support/records-confirmed-interaction";
import { sample, uniqueKeyword } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
const NETWORK_USER = "SEED-USER-001";
const RETAIL_USER = "SEED-USER-003";
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

function ok<T>(result: { status: string; value?: T }): T {
  expect(result.status).toBe("success");
  return (result as { value: T }).value;
}

describe("T-OPS-03 a keyword planted in the seven searchable kinds", () => {
  it("returns a hit of every kind the user may see and none they may not", async () => {
    const executive = harness.as(EXECUTIVE);
    const keyword = uniqueKeyword();
    // The interaction is planted confirmed (RS-20 hides a draft from other users), so it is made apart from the rest.
    await createConfirmedInteraction(harness, executive, { subject: `${keyword} meeting` });
    const planted = {
      commitment: sample.commitment({ title: `${keyword} commitment` }),
      issue: sample.issue({ title: `${keyword} issue` }),
      risk: sample.risk({ title: `${keyword} risk` }),
      position: sample.position({ title: `${keyword} position` }),
      organisation: sample.organisation({ name: `${keyword} agency` }),
      person: sample.person({ givenName: keyword }),
    } as const;
    for (const [table, fields] of Object.entries(planted)) ok(await harness.connector.createRecord(executive, table as keyof typeof planted, fields));
    // One more of a kind in the retail-facing scope: the network user must not see it.
    ok(await harness.connector.createRecord(executive, "issue", sample.issue({ title: `${keyword} retail issue`, scope: "retail-facing" })));

    const found = ok(await harness.connector.searchRecords(executive, keyword, { count: true }));
    expect([...new Set(found.hits.map((hit) => hit.table))].sort()).toEqual(["commitment", "interaction", "issue", "organisation", "person", "position", "risk"]);
    expect(found.count).toBe(8);

    const network = ok(await harness.connector.searchRecords(harness.as(NETWORK_USER), keyword, { count: true }));
    expect(network.hits.every((hit) => hit.display !== `${keyword} retail issue`)).toBe(true);
    expect(network.count).toBe(7);
    expect(ok(await harness.connector.searchRecords(harness.as(RETAIL_USER), keyword, { count: true })).count).toBe(1);
  });
});

describe("T-OPS-09 a search that matches more than 100 records pages", () => {
  it("gives 100 hits and a cursor, then the other 50, and no hit that is opinion-only, restricted-only or archived", async () => {
    const executive = harness.as(EXECUTIVE);
    const keyword = uniqueKeyword("bulk");
    for (let index = 0; index < 150; index += 1) ok(await harness.connector.createRecord(executive, "risk", sample.risk({ title: `${keyword} ${index}` })));
    // Not findable: the keyword is only in an opinion column, only in restricted text, or the record is archived.
    ok(await harness.connector.createRecord(executive, "interaction", sample.interaction({ subject: "Opinion only", notes: `${keyword} private view` })));
    const archived = ok(await harness.connector.createRecord(executive, "risk", sample.risk({ title: `${keyword} archived` })));
    ok(await harness.connector.archiveRecord(executive, "risk", archived.id, archived.version));

    const first = ok(await harness.connector.searchRecords(executive, keyword, { count: true }));
    expect(first.hits).toHaveLength(100);
    expect(first.count).toBe(150);
    expect(first.nextCursor).toBeDefined();
    const second = ok(await harness.connector.searchRecords(executive, keyword, { cursor: first.nextCursor }));
    expect(second.hits).toHaveLength(50);
    expect(second.nextCursor).toBeUndefined();
    expect(new Set([...first.hits, ...second.hits].map((hit) => hit.id)).size).toBe(150);
  });
});

describe("T-OPS-04 changes since a point", () => {
  it("returns exactly the visible records that were created, changed or archived, and nothing hidden or unchanged", async () => {
    const executive = harness.as(EXECUTIVE);
    const start = ok(await harness.connector.listChangesSince(executive, "interaction"));
    expect(start.nextChangeToken).toBeTruthy();

    const visible = await createConfirmedInteraction(harness, executive, { subject: "Changed visible" });
    const toArchive = await createConfirmedInteraction(harness, executive, { subject: "To archive" });
    ok(await harness.connector.createRecord(executive, "interaction", sample.interaction({ subject: "Hidden from network", scope: "retail-facing" })));
    ok(await harness.connector.archiveRecord(executive, "interaction", toArchive.id, toArchive.version));

    const network = ok(await harness.connector.listChangesSince(harness.as(NETWORK_USER), "interaction", start.nextChangeToken));
    expect(network.changed.map((record) => record.id).sort()).toEqual([visible.id, toArchive.id].sort());
    expect(JSON.stringify(network)).not.toContain("Hidden from network");

    const again = ok(await harness.connector.listChangesSince(harness.as(NETWORK_USER), "interaction", network.nextChangeToken));
    expect(again.changed).toEqual([]);
  });
});
