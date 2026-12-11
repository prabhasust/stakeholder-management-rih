// F-020 T030 (TS T-CHK-09; PC-09; FR-022, NFR-PRV-04, P-10): a user without the column profile is never offered sentiment.
// U4 (a data steward) holds a copy of the showcase email CAP-C37; the key gives U4 every value but sentiment. Sentiment is
// not asked of the assistant for U4, so the mock never returns one, and no reply, row or empty place mentions it.
// Written before the door (T034, T037): it fails until the door is built.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, copyItemTo, expectedFor, itemOwnedBy, keyForms, logRowsOf, openAndRequest, prepareAiCapture, sentRequests, shownForms,
  startAiCaptureSystem, START_LIMIT, valuesOfField,
} from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U4 } = aiUsers();
const SHOWCASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

describe("T-CHK-09 PC-09 sentiment for a user without the column profile", () => {
  it("fr_022 the control: U1, who holds the profile, is asked for sentiment and is shown it", async () => {
    const reply = await openAndRequest(system, U1, itemOwnedBy(SHOWCASE, U1));
    expect(reply.status, reply.text).toBe(200);
    expect(sentRequests(system)[0]?.requestedFields).toContain("sentiment");
    expect(valuesOfField(reply, "sentiment")).toHaveLength(1);
  });

  it("fr_022 U4: `sentiment` is not in requestedFields, and there is no value, row or empty place for it in any reply", async () => {
    const itemId = await copyItemTo(system, SHOWCASE, U1, U4);
    const reply = await openAndRequest(system, U4, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("shown");

    const [request] = sentRequests(system);
    expect(request.requestedFields, "what is asked of the assistant").not.toContain("sentiment");
    expect(request.requestedFields).toEqual(expect.arrayContaining(["summary", "topics", "organisations", "roles"]));
    expect(shownForms(reply)).toEqual(keyForms(expectedFor(SHOWCASE, U4)));
    expect(valuesOfField(reply, "sentiment")).toEqual([]);
    expect(logRowsOf(system, itemId).filter((row) => row.srih_field === "sentiment")).toEqual([]);
    // No empty place either: the word is nowhere in the reply, as a field, a value or a key.
    expect(reply.text.toLowerCase()).not.toContain("sentiment");
  });
});
