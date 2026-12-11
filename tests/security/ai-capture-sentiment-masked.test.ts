// F-020 T055 (TS T-SEN-02; FR-022, NFR-PRV-04, FS-ACC-05, DC-09, P-10): a user without the column profile and sentiment.
// U4 (a data steward) holds a copy of the showcase email CAP-C37, with sentiment in Suggest. Sentiment is not requested (the
// assistant mock's field log), not shown, not logged as a suggestion row, and nothing in any reply says it exists. A confirm that
// still sends `ai.sentiment` is refused 403 (`sentiment_masked`, field `ai`), the refusal is logged, and nothing is saved.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { aiUsers, captureFieldLog, copyItemTo, itemOwnedBy, logRowsOf, openAndRequest, prepareAiCapture, sentRequests, startAiCaptureSystem, START_LIMIT } from "../helpers/ai-capture-door";
import { acceptingEverything, confirmWith, openWithProposal } from "../helpers/ai-capture-confirm";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U4 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

describe("T-SEN-02 FR-022 U4 has no sign of sentiment", () => {
  it("fr_022 not requested, not shown, not logged, and the word is in no reply", async () => {
    const itemId = await copyItemTo(system, CASE, U1, U4);
    const proposal = await openAndRequest(system, U4, itemId);
    expect(proposal.status, proposal.text).toBe(200);

    expect(sentRequests(system)[0].requestedFields, "what the assistant is asked for").not.toContain("sentiment");
    // The mock's own log names the fields asked for; none of them is sentiment.
    expect(JSON.stringify(captureFieldLog(system)).toLowerCase(), "the mock's field log").not.toContain("sentiment");
    expect(proposal.text.toLowerCase(), "the proposal reply").not.toContain("sentiment");
    expect(logRowsOf(system, itemId).filter((row) => row.srih_field === "sentiment"), "no log row").toEqual([]);
  });

  it("fr_022 the review of U4's item says nothing of sentiment either", async () => {
    const itemId = await copyItemTo(system, CASE, U1, U4);
    const opened = await openWithProposal(system, U4, itemId);
    expect(JSON.stringify(opened.review.body).toLowerCase()).not.toContain("sentiment");
  });

  it("fr_022 a confirm by U4 with ai.sentiment is 403 sentiment_masked, logged, and nothing is saved", async () => {
    const itemId = await copyItemTo(system, CASE, U1, U4);
    const opened = await openWithProposal(system, U4, itemId);
    const { body } = acceptingEverything(opened);
    body.ai.sentiment = "positive";
    const logBefore = system.records.accessLogRows().length;
    const interactionsBefore = system.records.readRows("srih_interactions").length;

    const refused = await confirmWith(opened, body);
    expect([refused.status, refused.body.field], refused.text).toEqual([403, "ai"]);
    expect(refused.body.detail).toBe("Your role cannot set sentiment.");
    expect(system.records.readRows("srih_interactions"), "no interaction was made").toHaveLength(interactionsBefore);

    const added = system.records.accessLogRows().slice(logBefore).filter((row) => row.srih_actinguser === U4 && row.srih_outcome === "refused");
    expect(added.length, "the refusal is in the access log").toBeGreaterThan(0);
  });

  it("fr_022 the same confirm without a sentiment is not refused for sentiment (the control)", async () => {
    const itemId = await copyItemTo(system, CASE, U1, U4);
    const opened = await openWithProposal(system, U4, itemId);
    const { body } = acceptingEverything(opened);
    expect(body.ai.sentiment).toBeUndefined();
    const reply = await confirmWith(opened, body);
    expect(reply.body?.detail).not.toBe("Your role cannot set sentiment.");
  });
});

describe("T-SEN-03 FR-022 sentiment is never written for U4", () => {
  it("fr_022 a confirm by U4 that is accepted writes an interaction without a sentiment", async () => {
    const itemId = await copyItemTo(system, CASE, U1, U4);
    const opened = await openWithProposal(system, U4, itemId);
    const { body } = acceptingEverything(opened);
    const reply = await confirmWith(opened, body);
    expect(reply.status, reply.text).toBe(201);
    expect(system.records.readRow("srih_interactions", String(reply.body.interactionId))?.srih_sentiment ?? null).toBeNull();
  });
});
