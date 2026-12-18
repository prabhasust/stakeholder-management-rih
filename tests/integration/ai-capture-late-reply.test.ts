// F-020 T031 (TS T-WAIT-02; FR-008, FR-018, NFR-AVL-10, P-08): the item is confirmed or dismissed while the assistant is
// answering. The reply is discarded: the door answers 200 `closed`, no suggestion row is written, and exactly one AI query
// entry `discarded_item_closed` is. The assistant mock is held at the point where it has read the request and not yet
// replied (its test-only `beforeReply`), and the user's own confirm or dismiss runs there, through F-018's doors.
// Written before the door (T086, T087): it fails until the door is routed.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, captureCalls, itemOwnedBy, logRowsOf, openAndRequest, prepareAiCapture, queryEntriesOf, queryEventsOf, requestProposal,
  startAiCaptureSystem, START_LIMIT,
} from "../helpers/ai-capture-door";
import { aiQueryEvents } from "../helpers/assistant-ask";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn } from "../support/capture-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const SHOWCASE = "CAP-C37";
// The hub's security-event outbox is not reset with the mocks, so each test counts only the events written after it began.
let earlierEvents = new Set<string>();
beforeEach(async () => {
  await prepareAiCapture(system);
  await system.runInternalPeopleSync();
  earlierEvents = new Set((await aiQueryEvents(system)).map((event) => JSON.stringify(event)));
}, 120_000);
const eventsOf = async (itemId: string) =>
  (await queryEventsOf(system, itemId)).filter((event) => !earlierEvents.has(JSON.stringify(event)));

/** Asks for the proposal and, while the assistant is answering, lets `during` change the item as its owner. */
async function proposalWhile(during: (owner: Awaited<ReturnType<typeof captureUserOn>>, itemId: string) => Promise<void>) {
  const itemId = itemOwnedBy(SHOWCASE, U1);
  const owner = await captureUserOn(system, U1);
  system.assistant.mock.overrideCaptureReply(system.assistant.runId, { caseId: SHOWCASE, beforeReply: () => during(owner, itemId) });
  const reply = await openAndRequest(system, U1, itemId);
  return { reply, itemId };
}

describe("T-WAIT-02 FR-008 a reply that arrives after the item was closed is discarded", () => {
  it("fr_008 confirmed while the assistant answers: 200 closed, no suggestion row, one AI query entry `discarded_item_closed`", async () => {
    let confirmed: { status: number; text: string } | undefined;
    const { reply, itemId } = await proposalWhile(async (owner, itemId) => {
      confirmed = await owner.confirm(await owner.open(itemId));
    });
    expect(reply.status, reply.text).toBe(200);
    expect(confirmed?.status, confirmed?.text).toBe(201);
    expect(reply.body).toMatchObject({ proposalState: "closed", values: [] });
    expect(captureCalls(system), "the assistant was asked once").toHaveLength(1);
    expect(logRowsOf(system, itemId)).toHaveLength(0);
    const [entry, ...more] = queryEntriesOf(system, itemId);
    expect(more, "exactly one entry").toEqual([]);
    expect(entry.srih_detail).toBe("aiOutcome=discarded_item_closed");
    expect(await eventsOf(itemId)).toHaveLength(1);
  });

  it("fr_008 dismissed while the assistant answers: the same", async () => {
    let dismissed: { status: number; text: string } | undefined;
    const { reply, itemId } = await proposalWhile(async (owner, itemId) => {
      const review = await owner.open(itemId);
      dismissed = await owner.dismiss(review.body.id, review.body.version);
    });
    expect(reply.status, reply.text).toBe(200);
    expect(dismissed?.status, dismissed?.text).toBe(200);
    expect(reply.body).toMatchObject({ proposalState: "closed", values: [] });
    expect(logRowsOf(system, itemId)).toHaveLength(0);
    expect(queryEntriesOf(system, itemId).map((entry) => entry.srih_detail)).toEqual(["aiOutcome=discarded_item_closed"]);
    expect(await eventsOf(itemId)).toHaveLength(1);
  });

  it("fr_008 a request for an item that is already closed is `closed` at once, with no assistant call and no entry", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const owner = await captureUserOn(system, U1);
    const review = await owner.open(itemId);
    expect((await owner.dismiss(review.body.id, review.body.version)).status).toBe(200);
    // Asked directly: opening a dismissed item is F-018's business; the door itself answers `closed` for an item that is not new.
    const reply = await requestProposal(system, owner.token, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ proposalState: "closed", values: [] });
    expect(captureCalls(system)).toHaveLength(0);
    expect(queryEntriesOf(system, itemId)).toHaveLength(0);
  });
});
