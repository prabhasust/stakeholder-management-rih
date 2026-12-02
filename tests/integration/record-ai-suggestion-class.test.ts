// An AI suggestion's value takes the data class of the field it targets (T-CLS-02; FR-024, FR-029, NFR-PRV-04, DEC-F005-03).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const WITH_PROFILE = "SEED-USER-001";
const WITHOUT_PROFILE = "SEED-USER-005";
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

describe("T-CLS-02 RS-10 the suggested value follows the class of its target field", () => {
  it("hides the value of a suggestion for an opinion field from a user without the profile, and shows a general one to both", async () => {
    const executive = harness.as("SEED-USER-004");
    const meeting = ok(await harness.connector.createRecord(executive, "interaction", sample.interaction()));
    const suggest = async (field: string, suggestedValue: string) => ok(await harness.connector.createRecord(executive, "ai-suggestion", {
      targetRecord: `interaction:${meeting.id}`, field, suggestedValue,
    }));
    const aboutOpinion = await suggest("notes", "A private view the model suggested");
    const aboutGeneral = await suggest("subject", "A subject the model suggested");

    const read = async (personaId: string, id: string) => ok(await harness.connector.readRecord(harness.as(personaId), "ai-suggestion", id, ["field", "suggestedValue"]));
    expect(await read(WITH_PROFILE, aboutOpinion.id)).toMatchObject({ field: "notes", suggestedValue: "A private view the model suggested" });
    expect(await read(WITHOUT_PROFILE, aboutOpinion.id)).toMatchObject({ field: "notes", suggestedValue: null });
    expect((await read(WITHOUT_PROFILE, aboutGeneral.id)).suggestedValue).toBe("A subject the model suggested");
    expect((await read(WITH_PROFILE, aboutGeneral.id)).suggestedValue).toBe("A subject the model suggested");
  });
});
