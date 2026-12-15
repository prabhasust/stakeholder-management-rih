// F-020 T055 (TS T-SEN-01, T-SEN-03; FR-022, FS-AIC-01, BRU-14, FS-ACC-05, DC-09; CR-F020-04): sentiment for a user who holds the
// column profile, as U1 on the showcase email CAP-C37 (sentiment in Suggest).
//   T-SEN-01 one value from the scale, marked "AI suggested", and the key's value for U1 (the reminder beside it is on the screen:
//            tests/e2e/ai-capture-sentiment.spec.ts)
//   T-SEN-03 an accepted or edited sentiment is written to the interaction and the write is in the access log; a rejected one is not
// The hub for U4, who holds no column profile, is in tests/security/ai-capture-sentiment-masked.test.ts.
// Written before the code (T058): the door already offers and writes sentiment from T034 and T044, so parts may pass at once.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { aiUsers, expectedFor, itemOwnedBy, prepareAiCapture, startAiCaptureSystem, START_LIMIT, valuesOfField } from "../helpers/ai-capture-door";
import { acceptingEverything, confirmWith, openWithProposal } from "../helpers/ai-capture-confirm";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const CASE = "CAP-C37";
const SCALE = ["positive", "neutral", "negative"];
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

/** What the key says U1 is shown as sentiment. */
const keyedSentiment = (): string => {
  const row = expectedFor(CASE, U1).expectedProposal.find((entry) => entry.field === "sentiment");
  if (row === undefined) throw new Error("The key gives U1 no sentiment for the showcase email.");
  return row.value;
};

/** The access-log entries that say a user created an interaction with this id. */
const createEntriesFor = (interactionId: string) =>
  system.records.accessLogRows().filter((row) => row.srih_action === "create" && row.srih_recordtable === "srih_interaction"
    && String(row.srih_recordids ?? "").split("\n").includes(interactionId));

describe("T-SEN-01 FR-022 sentiment shown to a holder of the column profile", () => {
  it("fr_022 U1 is shown one sentiment, from the scale, marked AI suggested, and it is the key's value", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const shown = valuesOfField(opened.proposal, "sentiment");
    expect(shown, "one sentiment value").toHaveLength(1);
    expect(SCALE).toContain(shown[0].value.sentiment);
    expect(shown[0]).toMatchObject({ aiSuggested: true, valueState: "ai_suggested" });
    expect(shown[0].value.sentiment).toBe(keyedSentiment());
  });
});

describe("T-SEN-03 FR-022, CR-F020-04 the accepted sentiment is written, and the write is logged", () => {
  it("fr_022 an accepted sentiment is on the interaction, and the access log holds the user's create entry for it", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const { body } = acceptingEverything(opened);
    expect(body.ai.sentiment, "the request carries the accepted sentiment").toBe(keyedSentiment());
    const confirmed = await confirmWith(opened, body);
    expect(confirmed.status, confirmed.text).toBe(201);
    const interactionId = String(confirmed.body.interactionId);

    expect(system.records.readRow("srih_interactions", interactionId)?.srih_sentiment).toBe(keyedSentiment());
    const entries = createEntriesFor(interactionId);
    expect(entries.length, "the write is in the access log").toBeGreaterThan(0);
    expect(entries.every((entry) => entry.srih_actinguser === U1 && entry.srih_outcome === "allowed")).toBe(true);
  });

  it("fr_022 an edited sentiment is written as the person chose it, not as the AI proposed it", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const [shown] = valuesOfField(opened.proposal, "sentiment");
    const chosen = SCALE.find((word) => word !== shown.value.sentiment)!;
    const { body } = acceptingEverything(opened);
    body.ai.sentiment = chosen;
    body.ai.outcomes = body.ai.outcomes.map((outcome: { valueId: string }) => (outcome.valueId === shown.valueId ? { ...outcome, valueState: "edited" } : outcome));
    const confirmed = await confirmWith(opened, body);
    expect(confirmed.status, confirmed.text).toBe(201);
    expect(system.records.readRow("srih_interactions", String(confirmed.body.interactionId))?.srih_sentiment).toBe(chosen);
  });

  it("fr_022 a rejected sentiment is not written", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const [shown] = valuesOfField(opened.proposal, "sentiment");
    const { body } = acceptingEverything(opened);
    delete body.ai.sentiment;
    body.ai.outcomes = body.ai.outcomes.map((outcome: { valueId: string }) => (outcome.valueId === shown.valueId ? { ...outcome, valueState: "rejected" } : outcome));
    const confirmed = await confirmWith(opened, body);
    expect(confirmed.status, confirmed.text).toBe(201);
    expect(system.records.readRow("srih_interactions", String(confirmed.body.interactionId))?.srih_sentiment ?? null).toBeNull();
  });
});
