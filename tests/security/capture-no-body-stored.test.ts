// No email or meeting body is ever stored (threat T-12; FR-019, NFR-PRV-02). After each step, every row of every table
// of the records mock is searched for a sentence that only the seeded body of CAP-C01 or CAP-C14 holds. The matching
// run part goes green at T033 and the confirm part at T045.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entitySetOf } from "../../connectors/record-store/mapping";
import { ALL_TABLE_NAMES } from "../../packages/canonical-model/types";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf, storedItemsOf } from "../support/capture-calls";
import { eventsOf, messagesOf } from "../support/capture-pack-seeds";

const EMAIL_SENTENCE = "The depot transformer upgrade is to be sequenced after the winter peak review.";
const MEETING_SENTENCE = "Please bring the revised feeder constraint map to this discussion.";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The tables holding either sentence, in any column of any row. */
function tablesHoldingABody(): string[] {
  return ALL_TABLE_NAMES.map(entitySetOf).filter((entitySet) => {
    const rows = JSON.stringify(system.records.readRows(entitySet));
    return rows.includes(EMAIL_SENTENCE) || rows.includes(MEETING_SENTENCE);
  });
}

const sources = () => [
  { ...firstOf("CAP-C01"), sourceType: "email" },
  { ...firstOf("CAP-C14"), sourceType: "calendar-event" },
];

describe("T-12 no body is stored", () => {
  it("fr_019 the seeded bodies hold the sentences searched for", () => {
    expect(messagesOf("CAP-C01")[0].message.body.content).toContain(EMAIL_SENTENCE);
    expect(eventsOf("CAP-C14")[0].event.body.content).toContain(MEETING_SENTENCE);
  });

  it("fr_019 after a save of an email and of a meeting", async () => {
    for (const { userId, reference, sourceType } of sources()) {
      const saved = await (await captureUserOn(system, userId)).save(reference, sourceType);
      expect(saved.status, saved.text).toBe(201);
    }
    expect(storedItemsOf(system, firstOf("CAP-C01").userId).length).toBeGreaterThanOrEqual(2);
    expect(tablesHoldingABody()).toEqual([]);
  });

  it("fr_019 after a matching run (green at T033)", async () => {
    system.records.reset();
    const user = await captureUserOn(system, firstOf("CAP-C14").userId);
    const run = await user.post("/calendar-matching/runs", undefined, { "idempotency-key": randomUUID() });
    expect(run.status, run.text).toBe(200);
    expect(tablesHoldingABody()).toEqual([]);
  });

  it("fr_019 after a confirm of an email and of a meeting (green at T045)", async () => {
    system.records.reset();
    // A confirm needs a colleague on the source, matched once the hub's internal people are in the register.
    await system.runInternalPeopleSync();
    for (const { userId, reference, sourceType } of sources()) {
      const user = await captureUserOn(system, userId);
      const confirmed = await user.confirm(await user.saveAndOpen(reference, sourceType));
      expect(confirmed.status, confirmed.text).toBe(201);
    }
    expect(tablesHoldingABody()).toEqual([]);
  });
});
