// A person has no role and none of the prohibited-data columns (T-DM-01, T-DM-10; FR-015, FR-023, D2, BRU-01,
// FS-REG-03, NFR-PRV-02, FS-DM-07, BRU-13).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadContract } from "../../connectors/record-store/contract";
import { entitySetOf } from "../../connectors/record-store/mapping";
import { TABLE_FIELDS } from "../../packages/canonical-model/types";
import { refusalOf } from "../support/records-model-fixtures";
import { EXECUTIVE_USER_ID, sample } from "../support/records-samples";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import { requestLogOf, startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const PROHIBITED = ["governmentid", "birthdate", "mobilephone"] as const;
let harness: ConnectorHarness;
let direct: RunningRecordsMock;
beforeAll(async () => {
  harness = await startConnectorHarness();
  direct = harness.running;
});
afterAll(async () => { await harness.close(); });

describe("T-DM-01 the Person has no role field", () => {
  it("has no role in the canonical type or the contract schema", () => {
    expect(TABLE_FIELDS.person.some((field) => /role/i.test(field))).toBe(false);
    const person = loadContract().document.components.schemas.Person as { properties: Record<string, unknown> };
    expect(Object.keys(person.properties).some((column) => /role/i.test(column))).toBe(false);
  });

  it("refuses a role sent on a person as bad_data and sends nothing", async () => {
    const result = await harness.connector.createRecord(harness.as("SEED-USER-004"), "person", { ...sample.person(), role: "owner" });
    expect(refusalOf(result)).toEqual({ category: "bad_data", fieldName: "role" });
    expect(requestLogOf(harness)).toHaveLength(0);
  });
});

describe("T-DM-10 RS-08 the prohibited-data columns are refused and not stored", () => {
  it.each(PROHIBITED)("refuses %s from the connector (it is not a field) and from another writer (RS-08)", async (column) => {
    const viaConnector = await harness.connector.createRecord(harness.as("SEED-USER-004"), "person", { ...sample.person(), [column]: "0000" });
    expect(refusalOf(viaConnector).category).toBe("bad_data");

    const before = direct.mock.rowCount(direct.run.runId, entitySetOf("person"));
    const id = "00000000-0000-4000-8000-00000000f00d";
    const reply = await direct.call("SEED-USER-004", "PATCH", `${API}/contacts(${id})`, {
      headers: { "If-None-Match": "*" },
      body: {
        lastname: "Synthetic", srih_persontype: "external", srih_scope: 100000000, srih_sensitivity: 100000000,
        "srih_responsibleperson@odata.bind": `/systemusers(${EXECUTIVE_USER_ID})`, [column]: "0000",
      },
    });
    expect(reply.status).toBe(400);
    expect(reply.body.error.message).toMatch(new RegExp(`^SRIH:RS-08:${column}`));
    expect(direct.mock.rowCount(direct.run.runId, entitySetOf("person"))).toBe(before);
    expect(direct.mock.readRow(direct.run.runId, "contacts", id)).toBeUndefined();
  });
});
