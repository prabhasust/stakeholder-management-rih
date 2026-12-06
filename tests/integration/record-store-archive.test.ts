// Archive keeps the record and its history, and the connector never sends a delete (T-ARC-01, T-ARC-02; FR-003, FR-028,
// NFR-DAT-01, NFR-DAT-02, BRU-10, FS-REG-01).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sample } from "../support/records-samples";
import { requestLogOf, startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

function ok<T>(result: { status: string; value?: T }): T {
  expect(result.status).toBe("success");
  return (result as { value: T }).value;
}

describe("T-ARC-01 create, change and archive leave three history entries", () => {
  it("lists create, change, archive in order, each with who and when", async () => {
    const context = harness.as(EXECUTIVE);
    const created = ok(await harness.connector.createRecord(context, "issue", sample.issue({ title: "History subject" })));
    const changed = ok(await harness.connector.updateRecord(context, "issue", created.id, created.version, { title: "History subject, changed" }));
    ok(await harness.connector.archiveRecord(context, "issue", created.id, changed.version));

    const history = ok(await harness.connector.readChangeHistory(context, "issue", created.id));
    expect(history.map((entry) => entry.action)).toEqual(["create", "change", "archive"]);
    for (const entry of history) {
      expect(entry.by).toMatch(/^[0-9a-f-]{36}$/);
      expect(Number.isNaN(Date.parse(entry.at))).toBe(false);
    }
  });

  it("gives not_found for the history of an id that does not exist, not an empty list", async () => {
    const result = await harness.connector.readChangeHistory(harness.as(EXECUTIVE), "issue", "00000000-0000-4000-8000-0000000000ee");
    expect(result.status === "failure" && result.error.category).toBe("not_found");
  });
});

describe("T-ARC-02 RS-12 an archived record leaves the default list and stays with includeArchived", () => {
  it("lists it only when asked", async () => {
    const context = harness.as(EXECUTIVE);
    const created = ok(await harness.connector.createRecord(context, "risk", sample.risk({ title: "Archive me", status: "open" })));
    ok(await harness.connector.archiveRecord(context, "risk", created.id, created.version));

    const idsOf = async (includeArchived: boolean): Promise<string[]> => {
      const page = ok(await harness.connector.listRecords(context, "risk", { where: { status: "open" }, fields: ["title"], includeArchived }));
      return page.records.map((record) => record.id);
    };
    expect(await idsOf(false)).not.toContain(created.id);
    expect(await idsOf(true)).toContain(created.id);
    const read = ok(await harness.connector.readRecord(context, "risk", created.id, ["title", "state"]));
    expect(read).toMatchObject({ title: "Archive me", state: "archived" });
  });

  it("never sends a delete: no call of the run reached the mock's delete operation", async () => {
    const context = harness.as(EXECUTIVE);
    const created = ok(await harness.connector.createRecord(context, "risk", sample.risk()));
    ok(await harness.connector.archiveRecord(context, "risk", created.id, created.version));
    expect(requestLogOf(harness).length).toBeGreaterThan(0);
    expect(requestLogOf(harness).some((entry) => entry.outcome.startsWith("deleteRecord"))).toBe(false);
    expect(harness.running.mock.auditActions(harness.running.run.runId, created.id)).not.toContain("delete");
  });
});
