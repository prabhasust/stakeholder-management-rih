// The connector refuses a change of scope or sensitivity before any call (T-SCP-07; FR-014 d, NFR-SEC-D03).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TableName } from "../../packages/canonical-model/types";
import { refusalOf, seedRoleId } from "../support/records-model-fixtures";
import { requestLogOf, startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

const ID = "00000000-0000-4000-8000-0000000000aa";

// One table for each way the store gives a record its scope: no parent, a parent, a link, a reference row.
const RULE_KINDS: Array<[string, TableName]> = [
  ["no-parent", "interaction"], ["child", "position-version"], ["link", "link"], ["reference", "role"],
];

describe("T-SCP-07 RS-13 updateRecord with scope or sensitivity in changes", () => {
  for (const [kind, table] of RULE_KINDS) {
    for (const field of ["scope", "sensitivity"]) {
      it(`${kind} (${table}): ${field} gives bad_data naming the field with RS-13, and nothing is sent`, async () => {
        const result = await harness.connector.updateRecord(harness.as("SEED-USER-004"), table, ID, "W/\"1\"", { [field]: "restricted" });
        expect(refusalOf(result)).toEqual({ category: "bad_data", ruleId: "RS-13", fieldName: field });
        expect(requestLogOf(harness)).toHaveLength(0);
      });
    }
  }

  it("still sends an ordinary change", async () => {
    const result = await harness.connector.updateRecord(harness.as("SEED-USER-004"), "role", seedRoleId("stakeholder"), "W/\"1\"", { description: "Changed" });
    expect(requestLogOf(harness).length).toBeGreaterThan(0);
    expect(result.status === "failure" && result.error.ruleId).not.toBe("RS-13");
  });
});
