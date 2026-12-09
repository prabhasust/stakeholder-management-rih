// F-018 T070 (TS-37; FR-030, FR-033, NFR-INT-03, NFR-AVL-11): the mail, calendar, documents and record-store mocks in
// each of the five fault modes, while capture saves, matches and confirms. In every case nothing is lost, doubled or
// reported as saved when it was not, and the words are those of plan "Performance and reliability".
// One started system for each mode, so a circuit breaker opened by one mode cannot answer for the next.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  belowHttp, confirmLetterBelowHttp, documentRowsNamed, letterName, MINUTE, openedLetterEmail,
} from "../support/capture-attachments";
import { calendarRequests, captureUserOn, confirmBodyOf, firstOf, storedItem, storedItemsOf } from "../support/capture-calls";
import {
  ENGAGER01, itemsFor, liveRows, matchingAs, meetingOf, readPointRows,
} from "../support/capture-matching";

const NOT_SAVED_YET = "Your email was not saved yet. Try again in a minute.";
const ORIGINAL_UNAVAILABLE = "The original can't be opened right now. Try again later.";
const SLOW_TEST = 300_000;

const MODES: ReadonlyArray<Exclude<FaultMode, "none">> = ["down", "slow", "throttled", "bad_data", "duplicate"];

const interactionCount = (system: StartedSystem) => system.records.readRows("srih_interactions").length;

/** The seeded records again, with our own staff in the register so a confirm can name one (F-016's confirm rule). */
async function freshRecords(system: StartedSystem): Promise<void> {
  system.records.reset();
  await system.runInternalPeopleSync();
}

/** Runs `work` while one mock run is in a fault mode, and always clears it. */
async function whileFaulty<T>(system: StartedSystem, runId: string, mode: FaultMode, work: () => Promise<T>): Promise<T> {
  system.setMockFault(runId, mode);
  try {
    return await work();
  } finally {
    system.setMockFault(runId, "none");
  }
}

describe.each(MODES)("TS-37 %s", (mode) => {
  const faultsTheCall = mode !== "duplicate";
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("mail: a save, the original and an email confirm never half happen", async () => {
    await freshRecords(system);
    const { user, userId, review } = await openedLetterEmail(system);
    const other = firstOf("CAP-C05");
    const saver = await captureUserOn(system, other.userId);
    const before = interactionCount(system);

    const { saved, source, confirmed } = await whileFaulty(system, system.outlook.mail.runId, mode, async () => ({
      saved: await saver.save(other.reference),
      source: await user.get(`/items/${review.body.id}/source`),
      confirmed: await user.confirm(review),
    }));
    const savedItems = storedItemsOf(system, other.userId).filter((row) => row.srih_sourcereference === other.reference);

    if (!faultsTheCall) {
      expect(saved.status, saved.text).toBe(201);
      expect(savedItems).toHaveLength(1);
      expect(source.body, source.text).toMatchObject({ outcome: "opened" });
      expect(confirmed.status, confirmed.text).toBe(201);
      expect(interactionCount(system)).toBe(before + 1);
      return;
    }
    expect(saved.status, saved.text).toBe(503);
    expect(saved.body).toMatchObject(mode === "throttled"
      ? { field: "source_throttled", detail: NOT_SAVED_YET }
      : { field: "source_unavailable", detail: ORIGINAL_UNAVAILABLE });
    expect(savedItems).toEqual([]);
    expect(source.body, source.text).toEqual({ outcome: "unavailable" });
    expect(confirmed.status, confirmed.text).toBe(503);
    expect(confirmed.body).toMatchObject({ field: "source_unavailable" });
    expect(interactionCount(system)).toBe(before);
    expect(storedItem(system, review.body.id)).toMatchObject({ srih_status: "new" });
    // The item is still the owner's to dismiss while mail is down: dismiss reads no mail.
    const dismissed = await whileFaulty(system, system.outlook.mail.runId, mode,
      () => user.dismiss(review.body.id, review.body.version));
    expect(dismissed.status, dismissed.text).toBe(200);
    expect(storedItemsOf(system, userId).filter((row) => row.srih_status === "confirmed" && row.srih_captureitemid === review.body.id)).toEqual([]);
  }, SLOW_TEST);

  it("calendar: matching offers nothing twice, and three failed runs alert once", async () => {
    system.records.reset();
    const meeting = meetingOf("CAP-C14");
    // Two instances stand for the backend before and after a restart: only the stored read point links them.
    const beforeRestart = matchingAs(system, ENGAGER01);
    const afterRestart = matchingAs(system, ENGAGER01);
    const alertsOf = async (matching: ReturnType<typeof matchingAs>) =>
      (await matching.events()).filter((event) => event.type === "flow.failed");

    // A repeated event, and a malformed one among good ones (`bad_data`), leave the list usable (F-017): the good
    // meetings are offered once each and the run does not count as failed.
    const failsTheList = mode !== "duplicate" && mode !== "bad_data";

    await whileFaulty(system, system.outlook.calendar.runId, mode, async () => {
      if (!failsTheList) {
        expect(await beforeRestart.run()).toMatchObject({ state: "ran" });
        return;
      }
      for (const run of [1, 2]) expect(await beforeRestart.run(), `run ${run}`).toMatchObject({ kind: "calendar_failed" });
      expect(await alertsOf(beforeRestart)).toEqual([]);
      expect(await afterRestart.run()).toMatchObject({ kind: "calendar_failed" });
      expect(await alertsOf(afterRestart)).toHaveLength(1);
      expect(await afterRestart.run()).toMatchObject({ kind: "calendar_failed" });
      expect(await alertsOf(afterRestart)).toHaveLength(1);
    });

    expect(itemsFor(system, ENGAGER01, meeting)).toHaveLength(failsTheList ? 0 : 1);
    if (failsTheList) {
      // Nothing was lost: the next good run offers the meeting once.
      await matchingAs(system, ENGAGER01).run();
      expect(itemsFor(system, ENGAGER01, meeting)).toHaveLength(1);
      expect(liveRows(readPointRows(system, ENGAGER01))[0]?.srih_failedruns).toBe(0);
    }
  }, SLOW_TEST);

  it("calendar: a meeting save says it plainly, and a meeting confirm reads no calendar", async () => {
    await freshRecords(system);
    const meeting = meetingOf("CAP-C14");
    const user = await captureUserOn(system, ENGAGER01);
    const saved = await user.save(meeting, "calendar-event");
    expect(saved.status, saved.text).toBe(201);
    const review = await user.open(saved.body.itemId);
    const second = await captureUserOn(system, ENGAGER01);
    const readsBefore = calendarRequests(system).length;
    const before = interactionCount(system);

    const confirmed = await whileFaulty(system, system.outlook.calendar.runId, mode, () => user.confirm(review));
    expect(confirmed.status, confirmed.text).toBe(201);
    expect(calendarRequests(system)).toHaveLength(readsBefore);
    expect(interactionCount(system)).toBe(before + 1);

    await freshRecords(system);
    const again = await whileFaulty(system, system.outlook.calendar.runId, mode, () => second.save(meeting, "calendar-event"));
    expect(again.status, again.text).toBe(faultsTheCall ? 503 : 201);
    if (faultsTheCall) expect(typeof again.body.detail).toBe("string");
    expect(itemsFor(system, ENGAGER01, meeting)).toHaveLength(faultsTheCall ? 0 : 1);
  }, SLOW_TEST);

  it("documents: the confirm saves, the file waits, and it is stored once", async () => {
    await freshRecords(system);
    const now = new Date();
    const confirmed = await whileFaulty(system, system.documents.runId, mode, () => confirmLetterBelowHttp(system, now));
    expect(confirmed.attachments).toEqual([{ name: letterName(), state: faultsTheCall ? "waiting" : "stored" }]);
    expect(documentRowsNamed(system, letterName())).toHaveLength(faultsTheCall ? 0 : 1);

    if (faultsTheCall) {
      expect(confirmed.waiting()).toMatchObject({ attachmentState: "waiting" });
      // Past the breaker's half minute and the row's own wait, as the next session tick would be.
      await new Promise((resolve) => setTimeout(resolve, 31_000));
      await belowHttp(system, confirmed.userId, new Date(now.getTime() + 70 * MINUTE)).retryDue();
      expect(documentRowsNamed(system, letterName())).toHaveLength(1);
    }
  }, SLOW_TEST);

  it("records: a confirm that fails keeps the item new and saves nothing; so does a save", async () => {
    await freshRecords(system);
    const { user, userId, review } = await openedLetterEmail(system);
    const body = confirmBodyOf(review);
    const other = firstOf("CAP-C05");
    const saver = await captureUserOn(system, other.userId);
    const before = interactionCount(system);

    // The record store is switched by its own control, not by the shared run manager.
    system.records.setFault(mode);
    const confirmed = await user.confirmWith(review.body.id, review.body.version, body);
    const saved = await saver.save(other.reference);
    system.records.setFault("none");
    const savedItems = () => storedItemsOf(system, other.userId).filter((row) => row.srih_sourcereference === other.reference);

    if (confirmed.status === 201) {
      expect(faultsTheCall, "a faulty record store reported a save").toBe(false);
      expect(interactionCount(system)).toBe(before + 1);
    } else {
      // 429 busy, or 503 unavailable: either way the user is told it did not happen.
      expect([429, 503], confirmed.text).toContain(confirmed.status);
      expect(interactionCount(system)).toBe(before);
      expect(storedItem(system, review.body.id)).toMatchObject({ srih_status: "new" });
    }
    expect(savedItems().length).toBe(saved.status === 201 ? 1 : 0);
    expect(storedItemsOf(system, userId).length).toBeGreaterThan(0);
  }, SLOW_TEST);
});
