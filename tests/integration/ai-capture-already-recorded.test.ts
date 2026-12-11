// F-020 T049 and the gap T047 left (FR-016, FR-017, IT-11; implementation-notes "FINDING (T047)"): an item whose email or meeting a
// colleague already recorded is closed when its owner opens it (F-018 FR-020, `closeAsRecorded`). If a proposal was stored
// before that, its log rows must not be left with no outcome: they are recorded `rejected` and emptied, as for a dismissal
// (the item keeps no values, so the log keeps none either), and the item's `aiProposal` is empty.
// Set-up: CAP-C16's second item is one a colleague's interaction already covers. A stored proposal is put on it the way the
// door would leave it (rows by the log writer, state `stored` by the owner). Written before the fix: it fails until
// `closeAsRecorded` is given the log writer.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { logRowsOf, logWriterOf, prepareAiCapture, proposalStateOf, setProposalState, startAiCaptureSystem, START_LIMIT, itemRow } from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn, storedItem } from "../support/capture-calls";
import { itemsNamed } from "../support/capture-pack-seeds";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

/** A seeded second item of a meeting two engagers attended, whose first attendee already confirmed. */
function secondItemOf(caseId: string) {
  const row = itemsNamed(caseId).find((item) => item.srih_status === "new")!;
  return { itemId: String(row.srih_captureitemid), userId: String(row._srih_user_value) };
}

/** Puts a stored proposal of two rows on the item: what the proposal door would have left. */
async function storeProposalOn(itemId: string, userId: string): Promise<string[]> {
  const requestId = randomUUID();
  const { connector, context } = logWriterOf(system);
  const rows = ["summary", "topics"].map((field) => ({
    id: randomUUID(), targetRecord: `capture-item:${itemId}`, field, suggestedValue: field === "summary" ? "A synthetic summary." : randomUUID(),
    sources: JSON.stringify({ requestId, source: "meeting", spans: [] }), time: new Date().toISOString(), user: userId,
  }));
  const written = await connector.createAiSuggestionRows(context, rows);
  expect(written.status, JSON.stringify(written)).toBe("success");
  await setProposalState(system, userId, itemId, { state: "stored", requestId, storedOn: new Date().toISOString(), rowCount: rows.length, notKnownNames: [] });
  return rows.map((row) => row.id);
}

describe("T049 / T047 gap: an item closed because a colleague recorded its source closes its log rows", () => {
  it("fr_016 every row is recorded `rejected` and emptied, and the item holds no proposal", async () => {
    const { itemId, userId } = secondItemOf("CAP-C16");
    const rowIds = await storeProposalOn(itemId, userId);
    expect(logRowsOf(system, itemId), "the rows are there before").toHaveLength(rowIds.length);

    const reply = await (await captureUserOn(system, userId)).open(itemId);
    expect(reply.body, reply.text).toMatchObject({ status: "confirmed", alreadyRecorded: { kind: "closed" } });

    const rows = logRowsOf(system, itemId);
    expect(rows.map((row) => row.srih_aisuggestionid).sort()).toEqual([...rowIds].sort());
    for (const row of rows) {
      expect(row.srih_action, "recorded rejected").toBe("rejected");
      expect(row.srih_suggestedvalue ?? "", "the value is emptied").toBe("");
      expect(row.srih_sources ?? "", "the sources are emptied").toBe("");
    }
    expect(proposalStateOf(system, itemId)).toBeNull();
    expect(storedItem(system, itemId).srih_status).toBe("confirmed");
  });

  it("fr_016 an item with no proposal closes as before, and the writer is not needed", async () => {
    const { itemId, userId } = secondItemOf("CAP-C16");
    const reply = await (await captureUserOn(system, userId)).open(itemId);
    expect(reply.body, reply.text).toMatchObject({ status: "confirmed", alreadyRecorded: { kind: "closed" } });
    expect(logRowsOf(system, itemId)).toEqual([]);
    expect(itemRow(system, itemId).srih_aiproposal ?? null).toBeNull();
  });
});
