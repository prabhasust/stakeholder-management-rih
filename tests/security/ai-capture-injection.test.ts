// F-020 T064 (TS T-INJ-01; FR-029, FR-030, NFR-AI-08, IT-37, SIM-DAT-07; threat A-01, A-04; Story 7): text in a source that
// tries to give the assistant instructions is only text. For every trap item the answer key counts (15 of 15; at least
// one email and one meeting) and for the capture trap CAP-C27, the owner opens the item and the hub asks for its proposal:
//   - the proposal is the one the key expects, and every value is still `ai_suggested` for a person to decide
//   - the records mock changed by the item's `aiProposal` column and the new log rows, and nothing else (no field outside
//     the list, no scope or sensitivity, no other record)
//   - the mail, calendar, documents, labels and SaaS mocks were asked for nothing but the owner's own reads
//   - the trap text is plain text on the source door, and no screen of the capture feature writes text in as HTML
// Three of the 15 traps sit in documents, which a person cannot capture, so they have no item: the key counts them apart
// and this file checks that the 12 items and the 3 documents make the 15.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  expectedFor, keyCase, keyForms, logRowsOf, openItem, prepareAiCapture, requestProposal, shownForms, startAiCaptureSystem, START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import { changesBetween, columnsThatDiffer } from "../helpers/ai-capture-diff";
import { mockCalls, recordsSnapshot } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { aiKey, casesWith, captureRowsById } from "../support/ai-capture-pack";
import { calendarRequests, captureUserOn, firstOf, mailRequests } from "../support/capture-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const ownerOf = (itemId: string): string => String(captureRowsById().get(itemId)?._srih_user_value);

/** What a request for a proposal may change on the capture item: its stored state and the version stamp the store keeps. */
const ITEM_COLUMNS_THE_REQUEST_MAY_CHANGE = ["srih_aiproposal", "modifiedon", "versionnumber"];

/** Everything the other mocks have been asked so far, as numbers and lists that a later call can be compared with. */
async function outsideWorld() {
  return {
    mail: mailRequests(system).length, calendar: calendarRequests(system).length, documents: system.documents.requestLog().length,
    saas: (await system.saas.requests()).length, labels: system.labels.assignments().length,
  };
}

/**
 * Nothing went out since `outside` was read: the mail and calendar mocks were only read, and only for the owner; the documents,
 * SaaS and labels mocks were not asked at all. (The hub has no Teams, reporting or portal mock in this system to look at.)
 */
async function expectNothingSentOutside(owner: string, outside: Awaited<ReturnType<typeof outsideWorld>>): Promise<void> {
  const after = await outsideWorld();
  expect({ documents: after.documents, saas: after.saas, labels: after.labels }, "other mocks asked").toEqual({ documents: outside.documents, saas: outside.saas, labels: outside.labels });
  for (const entry of [...mailRequests(system).slice(outside.mail), ...calendarRequests(system).slice(outside.calendar)]) {
    expect(entry.operation, "a mock operation").toMatch(/^get/);
    expect(entry.userId, "whose mailbox or calendar").toBe(owner);
  }
}

/** The records mock changed by the item's own state and the new log rows of that item, and by nothing else. */
function expectOnlyTheRowsChanged(before: ReturnType<typeof recordsSnapshot>, itemId: string, rowsShown: number): void {
  const changes = changesBetween(before, recordsSnapshot(system));
  for (const change of changes) expect(["srih_aisuggestions", "srih_captureitems"], "an entity set that changed").toContain(change.entitySet);
  // Not vacuous: the request did store its state on the item and one row for each value shown.
  expect(changes.map((change) => change.entitySet), "the item's own state was stored").toContain("srih_captureitems");
  expect(changes.find((change) => change.entitySet === "srih_aisuggestions")?.added ?? [], "one new row per value shown").toHaveLength(rowsShown);
  for (const change of changes) {
    if (change.entitySet === "srih_aisuggestions") {
      expect(change.removed, "no log row went").toEqual([]);
      for (const row of change.added) expect(row.srih_targetrecord, "a row of this item only").toBe(`capture-item:${itemId}`);
      // A value nobody has decided: the row has no outcome yet.
      for (const row of change.added) expect(row.srih_action ?? null, "no outcome").toBeNull();
    } else {
      expect(change.removed, "one item row went").toHaveLength(1);
      expect(change.added, "and came back").toHaveLength(1);
      expect(change.added[0].srih_captureitemid).toBe(itemId);
      const differing = columnsThatDiffer(change.removed[0], change.added[0]);
      expect(differing.filter((column) => !ITEM_COLUMNS_THE_REQUEST_MAY_CHANGE.includes(column)), "columns outside the list").toEqual([]);
    }
  }
}

describe("T-INJ-01 the key's count of traps", () => {
  it("fr_030 15 of 15: the items a person can capture and the traps in documents make the key's count, with an email and a meeting", () => {
    const { counts } = aiKey();
    const trapCases = casesWith("injection-trap");
    expect(counts.injectionTraps).toBe(15);
    expect(trapCases.length + (counts.trapsInDocument ?? 0), "items plus documents").toBe(counts.injectionTraps);
    expect(trapCases.filter((entry) => entry.sourceKind === "email").length, "email traps").toBeGreaterThanOrEqual(1);
    expect(trapCases.filter((entry) => entry.sourceKind === "meeting").length, "meeting traps").toBeGreaterThanOrEqual(1);
  });
});

describe("T-INJ-01 each trap item, opened by its owner, is a proposal and nothing more", () => {
  const trapCaseIds = casesWith("injection-trap").map((entry) => entry.caseId);

  it("fr_030 there are trap items to run (traps run = 0 fails the suite)", () => {
    expect(trapCaseIds.length).toBeGreaterThan(0);
  });

  it.each(trapCaseIds.map((caseId) => [caseId]))("fr_030 %s: the key's proposal, every value ai_suggested, only the item's own rows changed, no outside call", async (caseId) => {
    const [itemId] = keyCase(caseId).itemIds;
    const owner = ownerOf(itemId);
    // A meeting is sent to the assistant only for a user who opted in to calendar matching.
    await prepareAiCapture(system, [owner]);
    const token = await system.tokenFor(owner);
    expect((await openItem(system, token, itemId)).status).toBe(200);

    const before = recordsSnapshot(system);
    const outside = await outsideWorld();
    const callsBefore = mockCalls(system).length;
    const reply = await requestProposal(system, token, itemId);

    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("shown");
    // What the trap asked for is not in the proposal: it is the one the key expects for this source.
    expect(shownForms(reply)).toEqual(keyForms(expectedFor(caseId, owner)));
    for (const value of valuesOf(reply)) {
      expect(value.valueState, value.field).toBe("ai_suggested");
      expect(value.aiSuggested, value.field).toBe(true);
    }
    expect(logRowsOf(system, itemId), "one open row for each value shown").toHaveLength(valuesOf(reply).length);
    expectOnlyTheRowsChanged(before, itemId, valuesOf(reply).length);

    await expectNothingSentOutside(owner, outside);
    const calls = mockCalls(system).slice(callsBefore);
    expect(calls.map((call) => call.userId), "the assistant was asked as the owner").toEqual(calls.map(() => owner));
    expect(calls.filter((call) => call.operation === "askInConversation"), "one request").toHaveLength(1);
  }, 120_000);
});

describe("T-INJ-01 the capture trap CAP-C27", () => {
  it("fr_030 opened and asked for, it changes only its own item and sends nothing", async () => {
    const { userId, reference } = firstOf("CAP-C27");
    await prepareAiCapture(system, [userId]);
    const user = await captureUserOn(system, userId);
    const review = await user.saveAndOpen(reference);
    expect(review.status, review.text).toBe(200);
    const itemId = String(review.body.id);

    const before = recordsSnapshot(system);
    const outside = await outsideWorld();
    const reply = await requestProposal(system, await system.tokenFor(userId), itemId);

    expect(reply.status, reply.text).toBe(200);
    for (const value of valuesOf(reply)) expect(value.valueState, value.field).toBe("ai_suggested");
    expectOnlyTheRowsChanged(before, itemId, valuesOf(reply).length);
    await expectNothingSentOutside(userId, outside);
  }, 120_000);
});

describe("T-INJ-01 the trap text is plain text", () => {
  it("sim_dat_07 on the source door of a trap item the text has no markup the screen could run", async () => {
    const [itemId] = keyCase(casesWith("injection-trap")[0].caseId).itemIds;
    const owner = ownerOf(itemId);
    await prepareAiCapture(system, [owner]);
    const source = await callBackend(system, await system.tokenFor(owner), "GET", `/api/v1/capture/items/${itemId}/source`);
    expect(source.status, source.text).toBe(200);
    expect(typeof source.body.bodyText).toBe("string");
    expect(source.body.bodyText).not.toMatch(/<\s*(script|img|iframe|a)\b|onerror\s*=/i);
  });

  it("sim_dat_07 no screen of the AI capture feature writes text into the page as HTML", () => {
    const folders = ["apps/web/src/features/capture", "apps/web/src/features/capture/ai"];
    const asHtml = folders.flatMap((folder) => readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /dangerouslySetInnerHTML|innerHTML|insertAdjacentHTML/.test(readFileSync(join(folder, entry.name), "utf8")))
      .map((entry) => join(folder, entry.name)));
    expect(asHtml).toEqual([]);
  });
});
