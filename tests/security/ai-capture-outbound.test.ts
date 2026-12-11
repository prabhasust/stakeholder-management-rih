// F-020 T064 (TS T-OUT-01, door-level T-MODE-01; FR-029, FR-030, FR-031, NFR-AI-08, NFR-INT-06, NFR-INT-13, IT-127, SIM-DAT-07):
// AI capture only asks. After a full scenario run (every email and meeting case of the answer key opened and asked for, and one
// proposal confirmed) the mail and calendar mocks were only read, and only for the signed-in owner; the documents, SaaS and
// labels mocks were not asked at all; and the assistant mock's log shows calls from the signed-in users alone, through CON-11.
// With the assistant not available at all (what a sandbox or live start with an unmet condition gives, FR-031), the door answers
// `not_available` and capture still works. The connector's own refusal to start with a condition unmet is T024's test.
// The hub has no Teams, reporting or portal mock in a started system, so those three are not looked at (see the notes).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  aiUsers, itemOwnedBy, openItem, prepareAiCapture, requestProposal, startAiCaptureSystem, START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import { acceptingEverything, confirmWith, openWithProposal } from "../helpers/ai-capture-confirm";
import { mockCalls } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { aiKey, captureRowsById } from "../support/ai-capture-pack";
import { calendarRequests, captureUserOn, firstOf, mailRequests } from "../support/capture-calls";
import { sweepProfilePath } from "../support/register-doors";

const ownerOf = (itemId: string): string => String(captureRowsById().get(itemId)?._srih_user_value);

/** The key's email and meeting cases (a note is never sent to the assistant), with the item and owner of each. */
function messageAndMeetingItems() {
  return aiKey().cases.filter((entry) => entry.sourceKind !== "note")
    .flatMap((entry) => entry.itemIds.map((itemId) => ({ caseId: entry.caseId, kind: entry.sourceKind, itemId, owner: ownerOf(itemId) })));
}

describe("T-OUT-01 a full scenario run sends nothing and calls the assistant only as the signed-in user", () => {
  let system: StartedSystem;
  // The run opens a hundred items for many users from one address, so the backend's rate limit is raised.
  beforeAll(async () => { system = await startAiCaptureSystem({ profilePath: sweepProfilePath() }); }, START_LIMIT);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("it_127 mail and calendar only read for the owner, no other mock asked, every assistant call by a signed-in user", async () => {
    const items = messageAndMeetingItems();
    expect(items.length, "items to run").toBeGreaterThanOrEqual(100);
    const owners = new Set(items.map((item) => item.owner));
    // A meeting is sent to the assistant only for a user who opted in to calendar matching.
    await prepareAiCapture(system, [...new Set(items.filter((item) => item.kind === "meeting").map((item) => item.owner))]);
    const before = {
      documents: system.documents.requestLog().length, saas: (await system.saas.requests()).length, labels: system.labels.assignments().length,
      mail: mailRequests(system).length, calendar: calendarRequests(system).length,
    };

    const refused: string[] = [];
    for (const item of items) {
      const token = await system.tokenFor(item.owner);
      await openItem(system, token, item.itemId);
      const reply = await requestProposal(system, token, item.itemId);
      if (reply.status !== 200) refused.push(`${item.caseId} ${reply.status}`);
    }
    expect(refused, "every item was asked for").toEqual([]);
    // One proposal is carried out as well: a confirm is the run's one write, and it writes only to the records store.
    const opened = await openWithProposal(system, aiUsers().U1, itemOwnedBy("CAP-C37", aiUsers().U1));
    expect(valuesOf(opened.proposal).length).toBeGreaterThan(0);
    const confirmed = await confirmWith(opened, acceptingEverything(opened).body);
    expect(confirmed.status, confirmed.text).toBe(201);

    expect({ documents: system.documents.requestLog().length, saas: (await system.saas.requests()).length, labels: system.labels.assignments().length })
      .toEqual({ documents: before.documents, saas: before.saas, labels: before.labels });
    const reads = [...mailRequests(system).slice(before.mail), ...calendarRequests(system).slice(before.calendar)];
    expect(reads.length, "the run did read sources").toBeGreaterThan(0);
    for (const entry of reads) {
      expect(entry.operation, "a mock operation").toMatch(/^get/);
      expect(owners.has(entry.userId), "a read as a signed-in owner").toBe(true);
    }

    const calls = mockCalls(system);
    expect(calls.length, "the assistant was asked").toBeGreaterThan(0);
    for (const call of calls) {
      expect(["startConversation", "askInConversation"], "an operation of CON-11").toContain(call.operation);
      expect(owners.has(call.userId), "a call as a signed-in owner").toBe(true);
    }
    // The mock's own log of each call names its origin: the hub, never the scenario engine or a control call.
    const fieldLog = system.assistant.mock.fieldLog(system.assistant.runId);
    expect(fieldLog.length).toBeGreaterThan(0);
    expect(fieldLog.filter((entry) => entry.origin !== "hub")).toEqual([]);
  }, 900_000);
});

describe("T-MODE-01 door level: no assistant available (a sandbox or live start with an unmet condition)", () => {
  let system: StartedSystem;
  // The same override a start in another mode gives: `createSimulatedAssistantServices` answers undefined (fail closed).
  beforeAll(async () => {
    system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true, backendExtras: { assistant: undefined } });
  }, START_LIMIT);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("fr_031 the door answers not_available with no value, the assistant is not called, and capture still saves, opens and confirms", async () => {
    // F-018's confirm needs a colleague of the user's organisation, so the directory is read first.
    await system.runInternalPeopleSync();
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    const review = await user.saveAndOpen(reference);
    expect(review.status, review.text).toBe(200);

    const asked = await requestProposal(system, await system.tokenFor(userId), String(review.body.id));
    expect(asked.status, asked.text).toBe(200);
    expect(asked.body.proposalState).toBe("not_available");
    expect(valuesOf(asked)).toEqual([]);
    expect(mockCalls(system), "no call to the assistant").toHaveLength(0);

    const list = await callBackend(system, await system.tokenFor(userId), "GET", "/api/v1/capture/items");
    expect(list.status, list.text).toBe(200);
    expect(list.text).toContain(String(review.body.id));
    const confirmed = await user.confirm(review);
    expect(confirmed.status, confirmed.text).toBe(201);
  }, 300_000);
});
