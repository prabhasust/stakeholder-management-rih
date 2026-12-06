// Two users change the same record: the second save on an old version is refused and the first change stays
// (T-CON-01; FR-043, SIM-CON-04, NFR-INT-03).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sample } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

describe("T-CON-01 RS-11 a save on an old version gives conflict", () => {
  it("keeps the first change and tells the second user it conflicted", async () => {
    const first = harness.as("SEED-USER-004");
    const second = harness.as("SEED-USER-002");
    const created = await harness.connector.createRecord(first, "issue", sample.issue({ title: "Shared issue" }));
    if (created.status !== "success") throw new Error("setup failed");
    const { id, version } = created.value;

    // Both read the same version.
    const readBySecond = await harness.connector.readRecord(second, "issue", id, ["title"]);
    expect(readBySecond.status === "success" && readBySecond.value.version).toBe(version);

    expect((await harness.connector.updateRecord(first, "issue", id, version, { title: "First user's title" })).status).toBe("success");
    const refused = await harness.connector.updateRecord(second, "issue", id, version, { title: "Second user's title" });
    expect(refused.status === "failure" && refused.error.category).toBe("conflict");

    const after = await harness.connector.readRecord(first, "issue", id, ["title"]);
    expect(after.status === "success" && after.value.title).toBe("First user's title");
  });
});
