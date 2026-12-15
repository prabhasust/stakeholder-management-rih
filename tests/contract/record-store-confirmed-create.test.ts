// An interaction confirmed as it is made, in one change set with its links (F-018 data-model §9; RS-05). The rule is the
// same as for a confirm of a draft; in a change set it is judged once every write is in, and nothing is kept if it fails.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ChangeSetWrite } from "../../connectors/record-store/port";
import { seedPersonId, seedRoleId } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { LEAD, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });

const INTERNAL = { person: seedPersonId("internal"), role: seedRoleId("client") };
const EXTERNAL = { person: seedPersonId("external"), role: seedRoleId("stakeholder") };

function confirmedWith(id: string, people: Array<typeof INTERNAL>): ChangeSetWrite[] {
  return [
    { action: "create", table: "interaction", id, fields: sample.interaction({ status: "confirmed" }) },
    ...people.map((entry): ChangeSetWrite => ({
      action: "create", table: "link", id: randomUUID(),
      fields: { ...entry, artefact: `interaction:${id}`, roleSource: "user" },
    })),
  ];
}
const stored = (id: string) => harness.running.mock.readRow(harness.running.run.runId, "srih_interactions", id);

describe("RS-05 a confirmed create in a change set", () => {
  it("fr_016 is taken when the set's links meet the rule", async () => {
    const id = randomUUID();
    const result = await harness.connector.applyChangeSet(harness.as(LEAD), confirmedWith(id, [INTERNAL, EXTERNAL]));
    expect(result.status, JSON.stringify(result)).toBe("success");
    expect(stored(id)?.srih_status).toBe("confirmed");
  });

  it("fr_016 is refused, with nothing kept, when they do not", async () => {
    const id = randomUUID();
    const writes = [...confirmedWith(id, [INTERNAL]), ...confirmedWith(randomUUID(), [INTERNAL, EXTERNAL])];
    const result = await harness.connector.applyChangeSet(harness.as(LEAD), writes);
    expect(result.status === "failure" && result.error.ruleId).toBe("RS-05");
    expect(stored(id)).toBeUndefined();
  });

  it("fr_016 a single create, which can have no link yet, is still refused", async () => {
    const result = await harness.connector.createRecord(harness.as(LEAD), "interaction", sample.interaction({ status: "confirmed" }));
    expect(result.status === "failure" && result.error.ruleId).toBe("RS-05");
  });
});
