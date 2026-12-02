// The store answers, but the content is wrong: a malformed body is `bad_data` and none of it is passed on; a row
// sent twice is returned once (T-FLT-04, T-FLT-05; FR-009, SIM-MCK-05, SIM-CON-04).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

describe("T-FLT-04 a malformed reply gives bad_data", () => {
  it("returns no field of the malformed body for a list or a read", async () => {
    const user = harness.as("SEED-USER-004");
    const listed = await harness.connector.listRecords(user, "interaction", { fields: ["subject"] });
    const one = await harness.connector.readRecord(user, "interaction", "00000000-0000-4000-8000-0000000000aa", ["subject"]);

    harness.running.setFault("bad_data");
    const badList = await harness.connector.listRecords(user, "interaction", { fields: ["subject"] });
    const badRead = await harness.connector.readRecord(user, "interaction", "00000000-0000-4000-8000-0000000000aa", ["subject"]);
    harness.running.setFault("none");

    expect(listed.status).toBe("success"); // the mock works in normal mode
    expect(one.status).toBe("failure"); // an unknown id is not found, not bad_data
    for (const result of [badList, badRead]) {
      expect(result.status).toBe("failure");
      expect(result.status === "failure" && result.error.category).toBe("bad_data");
      expect(JSON.stringify(result)).not.toContain("shape");
      expect("value" in result).toBe(false);
    }
  });
});

describe("T-FLT-05 a duplicated row is returned once", () => {
  it("lists each id once in duplicate mode", async () => {
    harness.running.setFault("duplicate");
    const listed = await harness.connector.listRecords(harness.as("SEED-USER-004"), "interaction", { fields: ["subject"] });
    harness.running.setFault("none");

    if (listed.status !== "success") throw new Error("list failed");
    const ids = listed.value.records.map((record) => record.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
