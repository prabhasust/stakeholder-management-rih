// Confirming makes one confirmed interaction from what the user agreed to, and empties the item (TS-21; FR-016, FR-018,
// FR-043, BRU-02, FS-CAP-06). Every refusal leaves the item `new`, with no interaction and no waiting row. Colleagues are matched
// only after the hub's internal people are in the register, so the sync runs after each reset.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { entitySetOf, fromRow } from "../../connectors/record-store/mapping";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { PLACEHOLDER_CLIENT_ROLE_ID } from "../../data/synthetic/hub-records";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import type { CaptureDoorServices } from "../../services/bff/src/api/capture-door-call";
import { confirmCaptureItemDoor } from "../../services/bff/src/api/capture-write-doors";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { attachmentKeyOf } from "../../services/bff/src/capture/fit-to-column";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  calendarRequests, captureUserOn, confirmBodyOf, firstOf, keptValuesOf, storedItem, withoutCreateRight,
} from "../support/capture-calls";
import { newItemFor } from "../support/capture-items";
import { ENGAGER01, itemsFor, meetingOf, rateRows, runOverHttp } from "../support/capture-matching";
import { caseOf, itemsNamed } from "../support/capture-pack-seeds";
import { engagerOf, readerAs } from "../support/capture-reader";
import { interactionWrites, newInteractionBody, storedInteraction, storedLinksOf } from "../support/interaction-writes";
import type { RegisterStoreHarness } from "../support/register-store-harness";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => {
  system.records.reset();
  await system.runInternalPeopleSync();
});

const countOf = (entitySet: string) => system.records.readRows(entitySet).length;
const waitingRowsOf = (interactionId: string) => system.records.readRows("srih_waitingattachments")
  .map((row): Record<string, unknown> => fromRow("waiting-attachment" as TableName, row))
  .filter((row) => row.interaction === interactionId);
const savedByAConfirm = () => [countOf(entitySetOf("interaction")), countOf(entitySetOf("link")), countOf("srih_waitingattachments")];

/** CAP-C01's email saved by its owner and opened. */
async function openedEmail(keep: string[] = []) {
  const { userId, reference } = firstOf("CAP-C01");
  const user = await captureUserOn(system, userId);
  const review = await user.saveAndOpen(reference);
  return { user, userId, reference, review, itemId: review.body.id as string, body: confirmBodyOf(review, keep) };
}

/** CAP-C14's meeting, saved by its owner and opened. */
async function openedMeeting() {
  const user = await captureUserOn(system, ENGAGER01);
  const review = await user.saveAndOpen(meetingOf("CAP-C14"), "calendar-event");
  return { user, review, itemId: review.body.id as string, body: confirmBodyOf(review) };
}

type Opened = Awaited<ReturnType<typeof openedMeeting>>;

/** Sends a confirm that must be refused, and checks that nothing at all was saved. */
async function refusedConfirm(opened: Opened, body: unknown, version: string = opened.review.body.version) {
  const before = savedByAConfirm();
  const reply = await opened.user.confirmWith(opened.itemId, version, body);
  expect(savedByAConfirm(), reply.text).toEqual(before);
  expect(storedItem(system, opened.itemId).srih_status).toBe("new");
  return reply;
}

describe("TS-21 one confirm, one interaction", () => {
  it("fr_016 CAP-C01 saves the interaction with its people, roles, team, level and source", async () => {
    const { user, userId, reference, review, itemId, body } = await openedEmail(["letter-depot-connection-staging.txt"]);
    const reply = await user.confirmWith(itemId, review.body.version, body);
    expect(reply.status, reply.text).toBe(201);
    expect(reply.body.attachments).toEqual([{ name: "letter-depot-connection-staging.txt", state: "stored" }]);

    const interactionId = reply.body.interactionId as string;
    expect(storedInteraction(system, interactionId)).toMatchObject({
      status: "confirmed", responsiblePerson: userId, subject: body.subject, interactionType: body.type,
      scope: body.scope, sensitivity: "general", sourceType: "email", sourceLink: reference,
    });
    expect(storedLinksOf(system, interactionId).map((link) => [link.person, link.role]).sort())
      .toEqual(body.people.map((person) => [person.person, person.role]).sort());
    expect(storedItem(system, itemId)).toMatchObject({ srih_status: "confirmed", _srih_interaction_value: interactionId });
    expect(keptValuesOf(storedItem(system, itemId))).toEqual([]);
    expect(waitingRowsOf(interactionId).map((row) => [row.attachmentName, row.attachmentState]))
      .toEqual([["letter-depot-connection-staging.txt", "stored"]]);
    expect((await interactionWrites.get(system, user.token, interactionId)).body.version).toBe(reply.body.version);
  });

  it("fr_016 the same key gives the same reply and saves nothing more", async () => {
    const { user, review, itemId, body } = await openedEmail();
    const key = randomUUID();
    const first = await user.confirmWith(itemId, review.body.version, body, key);
    const saved = savedByAConfirm();
    const repeat = await user.confirmWith(itemId, review.body.version, body, key);
    expect([repeat.status, repeat.body]).toEqual([201, first.body]);
    expect(savedByAConfirm()).toEqual(saved);
  });

  it("fr_016 an internal-only type is saved with internal people only (CAP-C06)", async () => {
    const { userId, reference } = firstOf("CAP-C06");
    const user = await captureUserOn(system, userId);
    const review = await user.saveAndOpen(reference);
    const reply = await user.confirmWith(review.body.id, review.body.version, { ...confirmBodyOf(review), type: "workshop" });
    expect(reply.status, reply.text).toBe(201);
  });

  it("fr_016 a meeting keeps its reference without the calendar being read again", async () => {
    const { user, review, itemId, body } = await openedMeeting();
    const reads = calendarRequests(system).length;
    const reply = await user.confirmWith(itemId, review.body.version, body);
    expect(reply.status, reply.text).toBe(201);
    expect(storedInteraction(system, reply.body.interactionId)).toMatchObject({ sourceType: "calendar-event", sourceLink: meetingOf("CAP-C14") });
    expect(calendarRequests(system)).toHaveLength(reads);
    expect(keptValuesOf(storedItem(system, itemId))).toEqual([]);
    const source = await callBackend(system, user.token, "GET", `/api/v1/interactions/${reply.body.interactionId}/source`);
    expect(source.body, source.text).toMatchObject({ outcome: "source_unavailable" });
  });

  it("fr_016 F-016's own create still refuses a calendar reference", async () => {
    const before = countOf(entitySetOf("interaction"));
    const token = await system.tokenFor(ENGAGER01);
    const reply = await interactionWrites.create(system, token, newInteractionBody(ENGAGER01, {
      source: { sourceType: "calendar-event", id: meetingOf("CAP-C14") },
    }));
    expect(reply.status, reply.text).toBeGreaterThanOrEqual(400);
    expect(countOf(entitySetOf("interaction"))).toBe(before);
  });

  it("fr_016 a note is saved as a note, with no source to view", async () => {
    const seeded = itemsNamed("CAP-C31").find((row) => row.srih_sourcetype === "note")!;
    const user = await captureUserOn(system, String(seeded._srih_user_value));
    const itemId = String(seeded.srih_captureitemid);
    const review = await user.open(itemId);
    const proposed = newInteractionBody(user.userId, { scope: review.body.scopeChoices[0], sensitivity: "general" });
    const reply = await user.confirmWith(itemId, review.body.version, proposed);
    expect(reply.status, reply.text).toBe(201);
    expect(storedInteraction(system, reply.body.interactionId)).toMatchObject({ sourceType: "note", status: "confirmed" });
    expect(keptValuesOf(storedItem(system, itemId))).toEqual([]);
    const source = await callBackend(system, user.token, "GET", `/api/v1/interactions/${reply.body.interactionId}/source`);
    expect(source.body, source.text).toMatchObject({ outcome: "no_source" });
  });
});

describe("TS-21 a matched meeting's rate record", () => {
  async function confirmedMatchedMeeting() {
    await runOverHttp(system, ENGAGER01);
    const itemId = String(itemsFor(system, ENGAGER01, meetingOf("CAP-C14"))[0].srih_captureitemid);
    const user = await captureUserOn(system, ENGAGER01);
    const review = await user.open(itemId);
    const confirm = () => user.confirmWith(itemId, review.body.version, confirmBodyOf(review));
    return { user, itemId, confirm };
  }

  it("fr_027 is marked confirmed", async () => {
    const { itemId, confirm } = await confirmedMatchedMeeting();
    const reply = await confirm();
    expect(reply.status, reply.text).toBe(201);
    const row = rateRows(system, ENGAGER01).find((rate) => rate.srih_captureitem === itemId || rate._srih_captureitem_value === itemId);
    expect(row?.srih_confirmed).toBe(true);
  });

  it("fr_027 counts one more confirmed meeting (green at T068)", async () => {
    const { user, confirm } = await confirmedMatchedMeeting();
    const before = (await user.get("/rate")).body?.confirmed;
    await confirm();
    expect((await user.get("/rate")).body?.confirmed).toBe(before + 1);
  });
});

/** One confirm request as the door is given it, so a test can hand it another reader or another mailbox. */
async function doorBelowHttp(user: SeededUser, itemId: string, body: unknown, mail?: unknown) {
  const version = (await (await captureUserOn(system, user.hubUserId)).open(itemId)).body?.version
    ?? system.records.readVersion("srih_captureitems", itemId);
  const access = createSimulatedAccessServices("simulated", system.recordsMock)!;
  const services: CaptureDoorServices = {
    access: mail ? { ...access, sources: { mailFor: () => mail, documentsFor: () => undefined } as never } : access,
    settingsReader: createAccessSettingsReader(), diagnostics: createAccessDiagnostics(() => undefined),
    replies: { kept: createIdempotentReplies(), inFlight: new Map() }, cursorKey: undefined, calendarMatchingSwitchedOn: true,
  };
  const call = {
    claims: { oid: user.hubUserId, groups: user.groupIds } as never, requestId: randomUUID(),
    route: { operation: "confirmCaptureItem" as const, id: itemId, kind: "write" as const }, query: new URLSearchParams(),
    body, headers: { idempotencyKey: randomUUID(), ifMatch: version as string },
  };
  const harness = { running: system.recordsMock } as unknown as RegisterStoreHarness;
  return { services, call, harness };
}

// The mail seed holds at most 10 files a message, so a mailbox that answers with more stands in (data-model §9.2).
describe("TS-49 more files than one change set holds", () => {
  it("fr_021 every kept file gets its waiting row, and the remainder row is archived", async () => {
    const user = engagerOf("network", "sensitive");
    const itemId = await newItemFor(system, user, { sourceType: "email" });
    const attachments = Array.from({ length: 70 }, (_, index) => ({
      attachmentRef: `attachment-${index}`, name: `file-${index}.txt`, kind: "file", sizeBytes: 10, isInline: false,
    }));
    const mail = { readSavedMessage: async () => ({ status: "success", value: { attachments } }) };
    const body = {
      ...newInteractionBody(user.hubUserId, { scope: "network", sensitivity: "general" }),
      attachments: attachments.map((file) => ({ attachmentKey: attachmentKeyOf(file.attachmentRef), keep: true })),
    };
    const { services, call, harness } = await doorBelowHttp(user, itemId, body, mail);

    const reply = await confirmCaptureItemDoor(services, call, readerAs(harness, user));

    expect(reply, JSON.stringify(reply).slice(0, 300)).toMatchObject({ kind: "ok", status: 201 });
    const rows = waitingRowsOf((reply as { body: { interactionId: string } }).body.interactionId);
    const references = rows.filter((row) => row.attachmentRef);
    expect(references.map((row) => row.attachmentRef).sort()).toEqual(attachments.map((file) => file.attachmentRef).sort());
    const remainder = rows.filter((row) => !row.attachmentRef);
    expect(remainder.map((row) => [row.state, row.pendingFileKeys ?? null])).toEqual([["archived", null]]);
  });
});

describe("TS-21 what a confirm refuses", () => {
  it("fr_016 a person with no role", async () => {
    const opened = await openedMeeting();
    const [first, ...others] = opened.body.people;
    const reply = await refusedConfirm(opened, { ...opened.body, people: [{ person: first.person }, ...others] });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "confirm_rule_role_missing"]);
  });

  it("fr_016 a 28th link", async () => {
    const opened = await openedMeeting();
    const people = Array.from({ length: 28 }, () => ({ person: randomUUID(), role: PLACEHOLDER_CLIENT_ROLE_ID }));
    const reply = await refusedConfirm(opened, { ...opened.body, people });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "people"]);
    expect(reply.body.detail).toBe("You can link up to 27 people here. Add the others on the interaction after saving.");
  });

  it("fr_016 a person the user can no longer open", async () => {
    const opened = await openedMeeting();
    const hidden = system.records.readRows(entitySetOf("person")).find((row) => JSON.stringify(row).includes("amelia.colbert@gov-sim.example"))!;
    const people = [...opened.body.people, { person: String(hidden.contactid), role: PLACEHOLDER_CLIENT_ROLE_ID }];
    const reply = await refusedConfirm(opened, { ...opened.body, people });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "people"]);
  });

  it.each([
    ["an unknown key", (keys: Choice[]) => [...keys, { attachmentKey: "0000000000000000", keep: true }]],
    ["a repeated key", (keys: Choice[]) => [...keys, keys[0]]],
    ["an unnamed key", () => []],
  ])("fr_021 an attachment list with %s", async (_case, change) => {
    const opened = await openedEmail();
    const reply = await refusedConfirm(opened, { ...opened.body, attachments: change(opened.body.attachments) });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "attachments"]);
  });

  it("fr_021 a key of a file that cannot be stored", async () => {
    const opened = await openedEmail();
    const unstorable = opened.review.body.attachments.find((file: { storable: boolean }) => !file.storable);
    const attachments = [...opened.body.attachments, { attachmentKey: unstorable.attachmentKey, keep: true }];
    const reply = await refusedConfirm(opened, { ...opened.body, attachments });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "attachments"]);
  });

  it("fr_021 a kept file that has since left the message", async () => {
    const opened = await openedEmail(["letter-depot-connection-staging.txt"]);
    const { userId, reference } = firstOf("CAP-C01");
    // The mailbox is not reset between tests, so the file is put back.
    let held: unknown[] = [];
    system.changeMailMessage(userId, reference, (message) => {
      held = message.attachments;
      message.attachments = message.attachments.filter((file) => file.name !== "letter-depot-connection-staging.txt");
    });
    try {
      const reply = await refusedConfirm(opened, opened.body);
      expect([reply.status, reply.body.field], reply.text).toEqual([400, "attachments"]);
    } finally {
      system.changeMailMessage(userId, reference, (message) => { message.attachments = held as typeof message.attachments; });
    }
  });

  it("fr_030 CAP-C33 an email that has left the mailbox", async () => {
    const seeded = itemsNamed("CAP-C33")[0];
    const user = await captureUserOn(system, String(seeded._srih_user_value));
    const itemId = String(seeded.srih_captureitemid);
    const review = await user.open(itemId);
    const proposed = newInteractionBody(user.userId, { scope: review.body.scopeChoices[0], sensitivity: "general" });
    const reply = await user.confirmWith(itemId, review.body.version, proposed);
    expect([reply.status, reply.body.field], reply.text).toEqual([409, "source_gone"]);
    expect(storedItem(system, itemId).srih_status).toBe("new");
  });

  it("fr_016 a version that is out of date", async () => {
    const opened = await openedMeeting();
    const reply = await refusedConfirm(opened, opened.body, 'W/"0"');
    expect(reply.status, reply.text).toBe(412);
  });

  it("fr_016 outside simulated mode, wherever F-016's confirm is refused", async () => {
    const opened = await openedMeeting();
    const sandbox = new RecordStoreConnector({
      ...DEFAULT_CONNECTOR_SETTINGS, mode: "sandbox", baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem,
    });
    const real = RecordStoreConnector.prototype.hasHiddenLinks;
    const spy = vi.spyOn(RecordStoreConnector.prototype, "hasHiddenLinks").mockImplementation((context, id) => real.call(sandbox, context, id));
    try {
      expect((await refusedConfirm(opened, opened.body)).status).toBe(503);
    } finally {
      spy.mockRestore();
    }
  });

  it.each([
    ["a team the user is not in", { scope: "retail-facing" }],
    ["a level the user is not cleared for", { sensitivity: "restricted" }],
  ])("fs_acc_05 %s, logged", async (_case, change) => {
    const opened = await openedMeeting();
    const reply = await refusedConfirm(opened, { ...opened.body, ...change });
    expect(reply.status, reply.text).toBe(403);
    expect(system.records.accessLogRows().some((row) => row.srih_requestid === reply.requestId)).toBe(true);
  });

  it("fr_041 another user's item is the same 404 as a made-up one", async () => {
    const other = await captureUserOn(system, firstOf("CAP-C01").userId);
    const body = newInteractionBody(other.userId);
    const foreignId = String(itemsNamed("CAP-C36")[0].srih_captureitemid);
    const foreign = await other.confirmWith(foreignId, 'W/"1"', body);
    const missing = await other.confirmWith(randomUUID(), 'W/"1"', body);
    expect([foreign.status, missing.status], foreign.text).toEqual([404, 404]);
    expect({ ...foreign.body, requestId: "" }).toEqual({ ...missing.body, requestId: "" });
    expect(storedItem(system, foreignId).srih_status).toBe("new");
  });

  it.each([["confirmed"], ["dismissed"]])("fr_017 a %s item is item_closed", async (status) => {
    const seeded = itemsNamed("CAP-C34").find((row) => row.srih_status === status)!;
    const user = await captureUserOn(system, String(seeded._srih_user_value));
    const reply = await user.confirmWith(String(seeded.srih_captureitemid), 'W/"1"', newInteractionBody(user.userId));
    expect([reply.status, reply.body.field], reply.text).toEqual([409, "item_closed"]);
  });

  it("fs_acc_05 CAP-C28 notes from a user without the column profile, logged", async () => {
    const steward = seededUsers().find((seeded) => seeded.hubUserId === caseOf("CAP-C28").users[0].userId)!;
    const itemId = await newItemFor(system, steward, { sourceType: "calendar-event" });
    const user = await captureUserOn(system, steward.hubUserId);
    const version = (await user.open(itemId)).body.version as string;
    const body = newInteractionBody(steward.hubUserId, {
      scope: steward.scopes[0], sensitivity: "general", fields: { notes: "Synthetic note." },
    });
    const before = savedByAConfirm();
    const reply = await user.confirmWith(itemId, version, body);
    expect(reply.status, reply.text).toBe(403);
    expect(savedByAConfirm()).toEqual(before);
    expect(storedItem(system, itemId).srih_status).toBe("new");
    expect(system.records.accessLogRows().some((row) => row.srih_requestid === reply.requestId)).toBe(true);
  });

  it("fr_042 CAP-C29 a note item whose owner may no longer see notes", async () => {
    const seeded = itemsNamed("CAP-C29")[0];
    const user = await captureUserOn(system, String(seeded._srih_user_value));
    const itemId = String(seeded.srih_captureitemid);
    const version = (await user.open(itemId)).body.version as string;
    const reply = await user.confirmWith(itemId, version, newInteractionBody(user.userId));
    expect([reply.status, reply.body.field], reply.text).toEqual([403, "note_masked"]);
    expect(storedItem(system, itemId).srih_status).toBe("new");
  });
});

describe("a repeat of a confirm", () => {
  async function confirmedMeetingWithKey() {
    const { user, review, itemId, body } = await openedMeeting();
    const key = randomUUID();
    expect((await user.confirmWith(itemId, review.body.version, body, key)).status).toBe(201);
    return { itemId, body, key, version: review.body.version as string, user };
  }

  it("fr_018 is refused and logged once the capture right is gone, with no interaction id", async () => {
    const { user, itemId, version, body, key } = await confirmedMeetingWithKey();
    await withoutCreateRight(ENGAGER01, async () => {
      const repeat = await user.confirmWith(itemId, version, body, key);
      expect(repeat.status, repeat.text).toBe(403);
      expect(repeat.body.interactionId).toBeUndefined();
      expect(system.records.accessLogRows().some((row) => row.srih_requestid === repeat.requestId)).toBe(true);
    });
  });

  // Over HTTP a user who has lost a level also loses sight of the item, so the door is called with their reader.
  it("fr_018 is refused once the user has lost clearance for the level they chose", async () => {
    const cleared = engagerOf("network", "sensitive");
    const itemId = await newItemFor(system, cleared, { sourceType: "note", noteText: "Synthetic note." });
    const body = newInteractionBody(cleared.hubUserId, { scope: "network", sensitivity: "sensitive" });
    const { services, call, harness } = await doorBelowHttp(cleared, itemId, body);

    const first = await confirmCaptureItemDoor(services, call, readerAs(harness, cleared));
    expect(first, JSON.stringify(first)).toMatchObject({ kind: "ok", status: 201 });
    const lowered = readerAs(harness, cleared, engagerOf("network", "general").groupIds);
    const repeat = await confirmCaptureItemDoor(services, call, lowered);
    expect(repeat).toMatchObject({ kind: "problem", problem: { kind: "not_allowed" } });
    expect(JSON.stringify(repeat)).not.toContain("interactionId");
  });

  it("fr_041 with the same key from another user is their own not found", async () => {
    const { itemId, version, body, key } = await confirmedMeetingWithKey();
    const other = await captureUserOn(system, firstOf("CAP-C35").userId);
    const reply = await other.confirmWith(itemId, version, body, key);
    expect(reply.status, reply.text).toBe(404);
    expect(reply.body.interactionId).toBeUndefined();
  });
});

interface Choice { attachmentKey: string; keep: boolean }
