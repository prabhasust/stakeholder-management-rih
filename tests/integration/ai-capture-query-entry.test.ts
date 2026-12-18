// F-020 T032 (TS T-LOG-02 and T-LOG-03; FR-018, FR-019, NFR-AI-13, NFR-AVL-10): every request the hub makes of the assistant, or
// declines to make for a reason of its own, leaves exactly one AI query entry in the access log and one `ai.query` security
// event. The entry names the capture item, the outcome (`aiOutcome=<outcome>`) and the request; the event says the step, the
// door (`capture`) and the number of rows. Neither holds the subject or the summary. A reply read back from storage, a
// refused caller, an item that is not the caller's and a request the hub throttles leave none.
// The ten outcomes of data-model section 9 are each driven from the started system and the assistant mock.
// Written before the access log writer (T035) and the door (T087): it fails until they are built.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, allQueryEntries, captureCalls, itemOwnedBy, logRowsOf, matchedMeetingItem, openAndRequest, openItem, prepareAiCapture, queryEntriesOf,
  queryEventsOf, referenceOf, requestProposal, setAiSwitch, startAiCaptureSystem, START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import { aiQueryEvents, profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { startSystem } from "../helpers/started-system";
import { captureUserOn } from "../support/capture-calls";
import { matchingAs } from "../support/capture-matching";
import { addNote, noteText, noteWriter } from "../support/capture-notes";

let system: StartedSystem;
// A slow assistant must time out within the test: the connector's attempt limit is made short for this file.
beforeAll(async () => { system = await startAiCaptureSystem({ assistantHarness: { connectorVariables: { CON11_ATTEMPT_TIMEOUT_MS: "8000" } } }); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U2, U6 } = aiUsers();
const SHOWCASE = "CAP-C37";
// The hub's security-event outbox is not reset with the mocks, so each test counts only the events written after it began.
let earlierEvents = new Set<string>();
beforeEach(async () => {
  await prepareAiCapture(system, [U2]);
  earlierEvents = new Set((await aiQueryEvents(system)).map((event) => JSON.stringify(event)));
}, 120_000);
const eventsOf = async (itemId: string) =>
  (await queryEventsOf(system, itemId)).filter((event) => !earlierEvents.has(JSON.stringify(event)));

const the = <T>(list: T[]): T => {
  expect(list, "exactly one").toHaveLength(1);
  return list[0];
};

/** What one request must leave behind: one entry and one event, with the outcome and the rows the request stored. */
async function expectOneEntry(itemId: string, outcome: string, rows: number, requestId?: string): Promise<void> {
  const entry = the(queryEntriesOf(system, itemId));
  expect(entry.srih_detail).toBe(`aiOutcome=${outcome}`);
  expect(String(entry.srih_requestid)).toMatch(/^[0-9a-f-]{36}$/);
  if (requestId !== undefined) expect(entry.srih_requestid).toBe(requestId);
  const event = the(await eventsOf(itemId));
  expect(event.detail).toContain(`step=${outcome}`);
  expect(event.detail).toContain("door=capture");
  expect(event.detail).toContain(`rows=${rows}`);
  expect(JSON.stringify([entry, event]).toLowerCase(), "no subject or summary text").not.toMatch(/subject|summary/);
}

describe("T-LOG-02 FR-018, NFR-AI-13 the ten outcomes each leave one entry and one event", () => {
  it("fr_018 proposed: one entry with the request id and the number of rows shown", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    await expectOneEntry(itemId, "proposed", valuesOf(reply).length, reply.body.requestId as string);
  });

  it("fr_018 ai_switched_off: the hub-wide AI switch is Off, nothing is sent", async () => {
    expect((await setAiSwitch(system, false)).status).toBe(200);
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(captureCalls(system)).toHaveLength(0);
    await expectOneEntry(itemId, "ai_switched_off", 0);
  });

  it("fr_018 not_sent_note: a pasted note is never sent", async () => {
    const writer = await captureUserOn(system, noteWriter());
    const added = await addNote(writer, noteText("CAP-NOTE-GOOD"));
    const itemId = added.body.itemId as string;
    expect((await openAndRequest(system, writer.userId, itemId)).status).toBe(200);
    await expectOneEntry(itemId, "not_sent_note", 0);
  });

  it("fr_018 not_sent_opted_out: a matched meeting whose user has since opted out", async () => {
    const itemId = await matchedMeetingItem(system, U2);
    const token = await system.tokenFor(U2);
    await openItem(system, token, itemId);
    await matchingAs(system, U2).set("off");
    const reply = await requestProposal(system, token, itemId);
    expect(reply.status, reply.text).toBe(200);
    await expectOneEntry(itemId, "not_sent_opted_out", 0);
  });

  it("fr_018 source_gone: the email was deleted at the source", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const token = await system.tokenFor(U1);
    await openItem(system, token, itemId);
    const restoreMail = system.removeMailMessage(U1, referenceOf(itemId));
    try {
      expect((await requestProposal(system, token, itemId)).status).toBe(200);
      await expectOneEntry(itemId, "source_gone", 0);
    } finally {
      restoreMail();
    }
  });

  it.each([
    ["down", "ai_unavailable"],
    ["throttled", "throttled"],
    ["bad_data", "bad_data"],
  ] as const)("fr_018 the assistant is %s: outcome %s, no row", async (fault, outcome) => {
    system.assistant.setFault(fault);
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(logRowsOf(system, itemId)).toHaveLength(0);
    await expectOneEntry(itemId, outcome, 0);
  });

  it("fr_018 timeout: the assistant is slower than the attempt limit", async () => {
    system.assistant.setFault("slow");
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    await expectOneEntry(itemId, "timeout", 0);
  }, 120_000);

  it("fr_018 discarded_item_closed: the item was dismissed while the assistant answered", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const owner = await captureUserOn(system, U1);
    system.assistant.mock.overrideCaptureReply(system.assistant.runId, {
      caseId: SHOWCASE,
      beforeReply: async () => { const review = await owner.open(itemId); await owner.dismiss(review.body.id, review.body.version); },
    });
    expect((await openAndRequest(system, U1, itemId)).status).toBe(200);
    await expectOneEntry(itemId, "discarded_item_closed", 0);
  });
});

describe("T-LOG-03 FR-018 nothing is written when nothing was asked or the caller was refused", () => {
  it("fr_018 a second request for a stored proposal (read back, not asked again) writes no further entry", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const first = await openAndRequest(system, U1, itemId);
    expect(first.status, first.text).toBe(200);
    const again = await requestProposal(system, await system.tokenFor(U1), itemId);
    expect(again.status, again.text).toBe(200);
    expect(queryEntriesOf(system, itemId)).toHaveLength(1);
    expect(await eventsOf(itemId)).toHaveLength(1);
  });

  it("fr_018 no sign-in (401), no right to AI (403), another user's item and a made-up item (404): no entry", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const noToken = await requestProposal(system, undefined, itemId);
    expect(noToken.status, noToken.text).toBe(401);
    const noRight = await requestProposal(system, await system.tokenFor(U6), itemId);
    expect([403, 404], noRight.text).toContain(noRight.status);
    const other = await requestProposal(system, await system.tokenFor(U2), itemId);
    expect(other.status, other.text).toBe(404);
    const madeUp = await callBackend(system, await system.tokenFor(U1), "POST", "/api/v1/capture/items/5eed0000-0000-4000-8000-00000000dead/proposal", { headers: { "idempotency-key": "5eed0000-0000-4000-8000-0000000000aa" } });
    expect(madeUp.status, madeUp.text).toBe(404);
    expect(allQueryEntries(system)).toHaveLength(0);
  });

  it("fr_018 an access log that cannot be written stops the request: 503 `log_unavailable`, no row stored", async () => {
    system.records.setAccessLogWritable(false);
    try {
      const itemId = itemOwnedBy(SHOWCASE, U1);
      const reply = await openAndRequest(system, U1, itemId);
      expect(reply.status, reply.text).toBe(503);
      expect(reply.body.type).toBe("urn:srih:problem:log_unavailable");
      expect(logRowsOf(system, itemId)).toHaveLength(0);
    } finally {
      system.records.setAccessLogWritable(true);
    }
  });
});

describe("T-LOG-03 FR-019 a request the hub throttles leaves no entry", () => {
  it("fr_019 the 429 of the hub's own rate limit is not an AI query", async () => {
    const limited = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(2) });
    try {
      const token = await limited.tokenFor(U1);
      const itemId = itemOwnedBy(SHOWCASE, U1);
      const statuses: number[] = [];
      for (let attempt = 0; attempt < 5; attempt += 1) statuses.push((await requestProposal(limited, token, itemId)).status);
      expect(statuses[0], "the first request is let through and answered").toBe(200);
      expect(statuses, "the limit was reached").toContain(429);
      // The same item is asked for again and again: the first request asks the assistant, the others read the stored answer or
      // are refused. Either way only the first leaves an entry.
      expect(allQueryEntries(limited)).toHaveLength(1);
    } finally {
      await limited.stop();
    }
  }, START_LIMIT);
});
