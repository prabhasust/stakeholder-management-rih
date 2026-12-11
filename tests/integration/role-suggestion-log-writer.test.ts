// F-015 (DEC-F015-COORD-02, RS-28 kept as it is): a role suggestion is written by the AI Suggestion log writer, never by a user token.
// The writer creates the row (target `interaction:<id>`, field roles, the person it is about), the row takes the stricter access of
// the interaction and the person, and the writer later sets the outcome with who decided and when. Every other write is still refused.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAiLogWriterCallContext } from "../../connectors/record-store/port";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

const logWriter = () => createAiLogWriterCallContext(
  "ai-suggestion-log-writer",
  (harness.running.run as unknown as { aiLogWriterToken: string }).aiLogWriterToken,
  { requestIdentifier: randomUUID() },
);

/** A draft meeting and a person, made as the executive, and the row of a suggestion about that person's role on it. */
async function meetingAndPerson(personOverrides = {}) {
  const executive = harness.as(EXECUTIVE);
  const meeting = ok(await harness.connector.createRecord(executive, "interaction", sample.interaction()));
  const person = ok(await harness.connector.createRecord(executive, "person", sample.person(personOverrides)));
  const row = (overrides = {}) => ({
    id: randomUUID(), targetRecord: `interaction:${meeting.id}`, field: "roles", suggestedValue: randomUUID(), sources: "", time: new Date().toISOString(),
    user: sample.interaction().responsiblePerson as string, suggestedPerson: person.id, ...overrides,
  });
  return { executive, meeting, person, row };
}

describe("a role suggestion is written by the log writer", () => {
  it("creates the row, which names its person and takes the stricter access of the interaction and the person", async () => {
    const { executive, row } = await meetingAndPerson({ sensitivity: "restricted" });
    const made = row();
    ok(await harness.connector.createAiSuggestionRows(logWriter(), [made]));
    const read = ok(await harness.connector.readRecord(executive, "ai-suggestion", made.id, ["field", "suggestedPerson", "sensitivity"]));
    expect(read).toMatchObject({ field: "roles", suggestedPerson: made.suggestedPerson, sensitivity: "restricted" });
  });

  it("sets the outcome once, with who decided and when, and refuses a second outcome", async () => {
    const { executive, row } = await meetingAndPerson();
    const made = row();
    ok(await harness.connector.createAiSuggestionRows(logWriter(), [made]));
    const decidedAt = new Date().toISOString();
    ok(await harness.connector.setAiSuggestionOutcomes(logWriter(), [{ id: made.id, action: "accepted", user: made.user, time: decidedAt }]));
    expect(ok(await harness.connector.readRecord(executive, "ai-suggestion", made.id, ["action", "user"]))).toMatchObject({ action: "accepted", user: made.user });
    const again = await harness.connector.setAiSuggestionOutcomes(logWriter(), [{ id: made.id, action: "rejected", user: made.user, time: decidedAt }]);
    expect(again.status).toBe("failure");
  });

  it("refuses a role row with no person, with a person that does not exist, or aimed at a record that is not an interaction", async () => {
    const { row } = await meetingAndPerson();
    const noPerson = await harness.connector.createAiSuggestionRows(logWriter(), [row({ suggestedPerson: undefined })]);
    const unknownPerson = await harness.connector.createAiSuggestionRows(logWriter(), [row({ suggestedPerson: randomUUID() })]);
    const wrongTarget = await harness.connector.createAiSuggestionRows(logWriter(), [row({ targetRecord: `commitment:${randomUUID()}` })]);
    expect([noPerson.status, unknownPerson.status, wrongTarget.status]).toEqual(["failure", "failure", "failure"]);
  });

  it("a user token still cannot create or decide a role suggestion (RS-28a)", async () => {
    const { executive, meeting, person, row } = await meetingAndPerson();
    const made = row();
    ok(await harness.connector.createAiSuggestionRows(logWriter(), [made]));
    const byUser = await harness.connector.createRecord(executive, "ai-suggestion", {
      targetRecord: `interaction:${meeting.id}`, field: "roles", suggestedValue: randomUUID(), suggestedPerson: person.id,
    });
    const read = ok(await harness.connector.readRecord(executive, "ai-suggestion", made.id, ["action"]));
    const decidedByUser = await harness.connector.updateRecord(executive, "ai-suggestion", made.id, String((read as { version?: string }).version ?? "*"), { action: "accepted" });
    expect([byUser.status, decidedByUser.status]).toEqual(["failure", "failure"]);
  });
});
