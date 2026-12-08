// Creating, confirming, closing and dismissing a capture item each leave an audit entry and a `record.change` event
// with the user, the time and the item, and no content (TS-28; FR-043, FS-ACC-08). The first part tests the one
// function every capture door writes through; the second part walks the doors with seeded cases and goes green as each
// door is built.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TableName } from "../../packages/canonical-model/types";
import type { SecurityEvent } from "../../packages/security-domain/src/ports/records";
import { raiseCaptureAlert, withCaptureChangeRecorded } from "../../services/bff/src/capture/capture-logging";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureCase } from "../support/capture-answer-key";
import { captureUserOn } from "../support/capture-calls";
import { itemsNamed } from "../support/capture-pack-seeds";
import { engagerOf, readerAs } from "../support/capture-reader";
import { captureSample } from "../support/capture-samples";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";
import { startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

const NOW = new Date("2026-12-08T01:00:00.000Z");
const OWNER = engagerOf("network", "sensitive");
const CONTENT = "Synthetic subject that must never be logged";

describe("TS-28 what capture records of a change", () => {
  let harness: RegisterStoreHarness;
  beforeAll(async () => { harness = await startRegisterStoreHarness(); });
  afterAll(async () => { await harness.close(); });

  const logRows = (requestId: string) => harness.running.mock.readRows(harness.running.run.runId, "srih_accesslogentries")
    .filter((row) => row.srih_requestid === requestId);

  function context() {
    const reader = readerAs(harness, OWNER);
    const securityEvents = createInMemorySecurityEventOutbox();
    const sent = async (): Promise<SecurityEvent[]> => (await securityEvents.listDue(new Date(8.64e15))).map((entry) => entry.event);
    return { reader, securityEvents, now: NOW, sent, requestId: reader.request.caller.requestId };
  }

  const createItem = (reader: ReturnType<typeof readerAs>, itemId: string) => () => reader.request.store.createRecord(
    "capture-item" as TableName,
    { ...captureSample["capture-item"](OWNER.hubUserId), proposedSummaryAndFields: CONTENT },
    itemId,
  );

  it("fr_043 a change writes one audit entry naming the item and one record.change event, with no content", async () => {
    const capture = context();
    const itemId = randomUUID();
    const result = await withCaptureChangeRecorded(capture, {
      step: "created", action: "create", itemId, scope: "network", sensitivity: "general", call: createItem(capture.reader, itemId),
    });
    expect(result.status).toBe("success");
    const naming = logRows(capture.requestId).filter((row) => String(row.srih_recordids).includes(itemId));
    expect(naming).toHaveLength(1);
    const events = await capture.sent();
    expect(events).toEqual([expect.objectContaining({
      type: "record.change", user: OWNER.hubUserId, time: NOW.toISOString(), record: { table: "srih_captureitem", id: itemId },
      scope: "network", sensitivity: "general", result: "allowed",
    })]);
    expect(JSON.stringify([events, logRows(capture.requestId)])).not.toContain(CONTENT);
  });

  it("fr_043 a change that failed sends no record.change event", async () => {
    const capture = context();
    const result = await withCaptureChangeRecorded(capture, {
      step: "dismissed", action: "edit", itemId: randomUUID(), scope: "network", sensitivity: "general",
      call: () => capture.reader.request.store.updateRecord("capture-item" as TableName, randomUUID(), 'W/"1"', { status: "dismissed" }),
    });
    expect(result.status).toBe("failure");
    expect(await capture.sent()).toEqual([]);
  });

  it("fr_043 with the access log down nothing is changed and no event is sent", async () => {
    const capture = context();
    const itemId = randomUUID();
    await capture.reader.user();
    harness.running.mock.setWritable(harness.running.run.runId, "srih_accesslogentries", false);
    const result = await withCaptureChangeRecorded(capture, {
      step: "created", action: "create", itemId, scope: "network", sensitivity: "general", call: createItem(capture.reader, itemId),
    });
    harness.running.mock.setWritable(harness.running.run.runId, "srih_accesslogentries", true);
    expect(result.status === "failure" && result.error.category).toBe("log_unavailable");
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_captureitems", itemId)).toBeUndefined();
    expect(await capture.sent()).toEqual([]);
  });

  it("bru_12 a support alert is one flow.failed event for a row and a reason, with no content", async () => {
    const capture = context();
    const alert = {
      flow: "capture-attachment", reason: "label_not_applied", record: { table: "srih_waitingattachment", id: randomUUID() },
      scope: "network", sensitivity: "general",
    } as const;
    await raiseCaptureAlert(capture, alert);
    await raiseCaptureAlert(capture, alert);
    expect(await capture.sent()).toEqual([expect.objectContaining({
      type: "flow.failed", record: alert.record, result: "failed", detail: "step=label_not_applied;flowId=capture-attachment",
    })]);
  });
});

describe("TS-28 each way a capture item changes, through its door", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  /** The seeded case's first user who has an item of it, with the case's first source reference. */
  async function seeded(caseId: string) {
    const found = captureCase(caseId);
    const user = found.users.find((candidate) => candidate.itemExpected)!;
    const token = await system.tokenFor(user.userId);
    const call = (method: string, path: string, options: { body?: unknown; version?: string } = {}) =>
      callBackend(system, token, method, `/api/v1/capture${path}`, {
        body: options.body,
        headers: { "idempotency-key": randomUUID(), ...(options.version ? { "if-match": options.version } : {}) },
      });
    return { userId: user.userId, reference: found.sourceRefs?.[0], call };
  }

  /**
   * The one audit entry of the change in this request that names the item, and the one record.change event of the item.
   * A request that also returns a ring-fenced item has a "read" entry of its own (FR-045), counted apart.
   */
  async function expectRecorded(requestId: string, itemId: string, userId: string) {
    const naming = system.records.accessLogRows().filter((row) =>
      row.srih_requestid === requestId && row.srih_action !== "read" && String(row.srih_recordids).includes(itemId));
    expect(naming).toHaveLength(1);
    const events = (await system.hubSecurityEvents()).filter((event) => event.type === "record.change"
      && event.record.id === itemId && event.detail.includes(requestId));
    expect(events).toEqual([expect.objectContaining({ user: userId })]);
  }

  it("fr_043 a save (CAP-C01)", async () => {
    const { userId, reference, call } = await seeded("CAP-C01-letter-from-known-stakeholder");
    const saved = await call("POST", "/saves", { body: { sourceType: "email", reference } });
    expect(saved.status).toBe(201);
    await expectRecorded(saved.requestId, saved.body.itemId, userId);
  });

  it("fr_043 a matching run (CAP-C14)", async () => {
    const { userId, call } = await seeded("CAP-C14-it07-opted-in-and-not");
    const run = await call("POST", "/calendar-matching/runs");
    expect(run.body).toMatchObject({ state: "ran" });
    const items = await call("GET", "/items");
    await expectRecorded(run.requestId, items.body.items[0].id, userId);
  });

  it("fr_043 pasted notes", async () => {
    const { userId, call } = await seeded("CAP-C26-notes-three-qualities");
    const added = await call("POST", "/notes", { body: { text: "Synthetic note." } });
    expect(added.status).toBe(201);
    await expectRecorded(added.requestId, added.body.itemId, userId);
  });

  it("fr_043 a confirm", async () => {
    // The colleague on the letter is matched once the hub's internal people are in the register.
    await system.runInternalPeopleSync();
    const { userId, reference } = await seeded("CAP-C01-letter-from-known-stakeholder");
    const user = await captureUserOn(system, userId);
    // The save may find the item an earlier test of this file made.
    const review = await user.saveAndOpen(String(reference));
    const confirmed = await user.confirm(review);
    expect(confirmed.status, confirmed.text).toBe(201);
    await expectRecorded(confirmed.requestId, review.body.id, userId);
  });

  it("fr_043 a dismiss", async () => {
    const { userId, call } = await seeded("CAP-C35-se-lead-inbox-at-T");
    const item = (await call("GET", "/items")).body.items[0];
    const review = await call("POST", `/items/${item.id}/review`);
    const dismissed = await call("POST", `/items/${item.id}/dismiss`, { version: review.body.version });
    expect(dismissed.status).toBe(200);
    await expectRecorded(dismissed.requestId, item.id, userId);
  });

  it("fr_043 a close as Already recorded (CAP-C16)", async () => {
    const found = captureCase("CAP-C16-two-opted-in-first-links-everyone");
    const second = found.users.filter((user) => user.itemExpected)[1];
    // The pack's case holds before the internal-people sync an earlier test ran (see TS-30).
    system.records.reset();
    const token = await system.tokenFor(second.userId);
    // The user's waiting item of this case's meeting, not whichever is listed first.
    const itemId = String(itemsNamed("CAP-C16").find((row) => row.srih_status === "new")!.srih_captureitemid);
    const review = await callBackend(system, token, "POST", `/api/v1/capture/items/${itemId}/review`);
    expect(review.body.alreadyRecorded?.kind).toBe("closed");
    await expectRecorded(review.requestId, itemId, second.userId);
  });
});
