// An AI suggestion's value takes the data class of the field it targets (T-CLS-02; FR-024, FR-029, NFR-PRV-04, DEC-F005-03).
// F-020 (RS-28, CR-F020-01) changed how a suggestion is made: a user no longer creates one; only the AI Suggestion log writer
// does, on a capture item, and at confirm it moves the row to the interaction that confirm made. So the rows here are made
// that way, and the RS-10 checks below are the ones F-005 wrote, unchanged.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAiLogWriterCallContext } from "../../connectors/record-store/port";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { captureSample } from "../support/capture-samples";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const WITH_PROFILE = "SEED-USER-001";
const WITHOUT_PROFILE = "SEED-USER-005";
const EXECUTIVE = "SEED-USER-004";
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

const logWriter = () => createAiLogWriterCallContext(
  "ai-suggestion-log-writer",
  (harness.running.run as unknown as { aiLogWriterToken: string }).aiLogWriterToken,
  { requestIdentifier: randomUUID() },
);

/** The executive's capture item, confirmed: it made one interaction, which the suggestions end up about. */
async function confirmedMeeting(): Promise<{ itemId: string; interactionId: string; owner: string }> {
  const executive = harness.as(EXECUTIVE);
  const owner = resolveSeededUserId(EXECUTIVE) as string;
  const item = ok(await harness.connector.createRecord(executive, "capture-item", captureSample["capture-item"](owner)));
  const meeting = ok(await harness.connector.createRecord(executive, "interaction", sample.interaction({ responsiblePerson: owner })));
  ok(await harness.connector.updateRecord(executive, "capture-item", item.id, item.version, { status: "confirmed", interaction: meeting.id }));
  return { itemId: item.id, interactionId: meeting.id, owner };
}

describe("T-CLS-02 RS-10 the suggested value follows the class of its target field", () => {
  it("refuses a suggestion a user tries to make (RS-28a, F-020)", async () => {
    const executive = harness.as(EXECUTIVE);
    const meeting = ok(await harness.connector.createRecord(executive, "interaction", sample.interaction()));
    const made = await harness.connector.createRecord(executive, "ai-suggestion", {
      targetRecord: `interaction:${meeting.id}`, field: "subject", suggestedValue: "A subject the model suggested",
    });
    expect(made.status).toBe("failure");
  });

  it("hides the value of a suggestion for an opinion field from a user without the profile, and shows a general one to both", async () => {
    const { itemId, interactionId, owner } = await confirmedMeeting();
    const row = (field: string, suggestedValue: string) => ({
      id: randomUUID(), targetRecord: `capture-item:${itemId}`, field, suggestedValue,
      sources: JSON.stringify({ requestId: randomUUID(), source: "email", spans: [] }), time: new Date().toISOString(), user: owner,
    });
    const aboutOpinion = row("notes", "A private view the model suggested");
    const aboutGeneral = row("subject", "A subject the model suggested");
    ok(await harness.connector.createAiSuggestionRows(logWriter(), [aboutOpinion, aboutGeneral]));
    ok(await harness.connector.setAiSuggestionOutcomes(logWriter(), [aboutOpinion, aboutGeneral].map(({ id }) => ({
      id, action: "accepted" as const, targetRecord: `interaction:${interactionId}`,
    }))));

    const read = async (personaId: string, id: string) => ok(await harness.connector.readRecord(harness.as(personaId), "ai-suggestion", id, ["field", "suggestedValue"]));
    expect(await read(WITH_PROFILE, aboutOpinion.id)).toMatchObject({ field: "notes", suggestedValue: "A private view the model suggested" });
    expect(await read(WITHOUT_PROFILE, aboutOpinion.id)).toMatchObject({ field: "notes", suggestedValue: null });
    expect((await read(WITHOUT_PROFILE, aboutGeneral.id)).suggestedValue).toBe("A subject the model suggested");
    expect((await read(WITH_PROFILE, aboutGeneral.id)).suggestedValue).toBe("A subject the model suggested");
  });
});
