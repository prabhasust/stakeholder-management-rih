// F-020 T028 (TS T-SEND-01 to T-SEND-05; FR-003, FR-004, FR-008, SIM-MCK-10, SIM-MCK-12, FS-CAP-07): what the hub sends to the
// assistant and when it sends nothing, through the started system and the assistant mock.
//   T-SEND-01 the field log holds only the request fields of that one item, with the contract's classes and the request id
//   T-SEND-02 an email with attachments sends no attachment name or content
//   T-SEND-03 a body of 40,000 characters is cut at 32,000 as written (never inside an escape), `bodyCut: true`; 32,000 whole
//   T-SEND-04 a matched meeting whose user opted out: `opted_out`, no calendar read, no call, entry `not_sent_opted_out`
//   T-SEND-05 pasted notes: `not_for_notes`, no note text reaches the mock, entry `not_sent_note`; confirm and dismiss still work
//   source gone: `source_gone`, no call, entry `source_gone`
// Written before the source builder (T033) and the door (T087): it fails until the door is routed.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadCaptureContract } from "../../connectors/assistant/mapping";
import { MOST_BODY_SENT } from "../../services/bff/src/capture/ai/proposal-limits";
import {
  OTHER_ENGAGER, aiUsers, captureCalls, captureFieldLog, itemOwnedBy, openAndRequest, openItem, prepareAiCapture, queryEntriesOf,
  queryEventsOf, referenceOf, requestProposal, sentRequests, startAiCaptureSystem, START_LIMIT, logRowsOf,
} from "../helpers/ai-capture-door";
import { mockCalls } from "../helpers/assistant-ask";
import type { StartedSystem } from "../helpers/started-system";
import { outlookRecords, type CalendarEvent, type Message } from "../support/capture-pack-seeds";
import { calendarRequests, captureUserOn, storedItemsOf } from "../support/capture-calls";
import { addNote, noteConfirmBody, noteText, noteWriter } from "../support/capture-notes";
import { ENGAGER01, matchingAs, originOf, runOverHttp } from "../support/capture-matching";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U2 } = aiUsers();
const EMAIL_ITEM = () => itemOwnedBy("CAP-C37", U1);
const MEETING_ITEM = () => itemOwnedBy("CAP-C35-1", U2);
beforeEach(async () => { await prepareAiCapture(system, [U2]); }, 120_000);

const messageOf = (itemId: string): Message => {
  const found = outlookRecords("sys-002.json").find((record) => record.realInterfaceForm.id === referenceOf(itemId));
  if (!found) throw new Error(`The mail seed holds no message ${referenceOf(itemId)}.`);
  return found.realInterfaceForm as unknown as Message;
};
const eventOf = (itemId: string): CalendarEvent => {
  const found = outlookRecords("sys-021.json").find((record) => record.realInterfaceForm.id === referenceOf(itemId));
  if (!found) throw new Error(`The calendar seed holds no event ${referenceOf(itemId)}.`);
  return found.realInterfaceForm as unknown as CalendarEvent;
};
const the = <T>(list: T[]): T => {
  expect(list, "exactly one").toHaveLength(1);
  return list[0];
};
const writtenLength = (text: string): number => JSON.stringify(text).length - 2;

describe("T-SEND-01 SIM-MCK-10, SIM-MCK-12 only the request fields of that one item are sent, with the contract's classes", () => {
  it.each([
    ["an email", EMAIL_ITEM, U1, ["from.address", "from.name", "to[].address", "sentAt"], ["organiser", "attendees", "startsAt", "endsAt"]],
    ["a meeting", MEETING_ITEM, U2, ["organiser.address", "organiser.name", "attendees[].address", "startsAt", "endsAt"], ["from", "to", "sentAt"]],
  ])("fr_003 %s: the field log names the contract's fields of this item, classed as the contract classes them", async (_kind, item, user, present, absent) => {
    const reply = await openAndRequest(system, user, item());
    expect(reply.status, reply.text).toBe(200);
    const entry = the(captureFieldLog(system));
    const classes = loadCaptureContract().requestClasses;
    const names = entry.fieldNames.filter((name) => name.startsWith("activity.value."));
    expect(names.length, "request fields logged").toBeGreaterThan(5);
    // dataClasses runs parallel to all fieldNames, so a name is matched to its class by its place among them all.
    names.forEach((name) => expect([name, entry.dataClasses[entry.fieldNames.indexOf(name)]], name).toEqual([name, classes[name]]));
    const written = names.map((name) => name.replace("activity.value.", ""));
    for (const part of present) expect(written, part).toContain(part);
    for (const part of absent) expect(written.some((name) => name === part || name.startsWith(`${part}.`) || name.startsWith(`${part}[`)), part).toBe(false);
    expect(entry.requestIdentifier, "the request identifier of the proposal").toBe(reply.body.requestId);
    for (const forbidden of ["opinion", "security", "prohibited", "unclassified"]) expect(entry.dataClasses).not.toContain(forbidden);
  });

  it("fr_003 the values sent are those of the opened item and nothing else: subject, sender, recipients and times of that message", async () => {
    const itemId = EMAIL_ITEM();
    expect((await openAndRequest(system, U1, itemId)).status).toBe(200);
    const sent = the(sentRequests(system));
    const message = messageOf(itemId);
    expect(sent).toMatchObject({ sourceKind: "email", subject: message.subject });
    expect((sent.from as { address: string }).address).toBe(message.from.emailAddress.address);
    expect((sent.to as Array<{ address: string }>).map((party) => party.address).sort()).toEqual(message.toRecipients.map((to) => to.emailAddress.address).sort());
    expect(sent.requestedFields).toEqual(expect.arrayContaining(["summary", "topics", "people", "organisations", "roles", "deadlines"]));
    expect(JSON.stringify(sent)).not.toContain(OTHER_ENGAGER);
  });

  it("fr_003 a meeting's value holds its subject, organiser and attendees", async () => {
    const itemId = MEETING_ITEM();
    expect((await openAndRequest(system, U2, itemId)).status).toBe(200);
    const sent = the(sentRequests(system));
    const event = eventOf(itemId);
    expect(sent).toMatchObject({ sourceKind: "meeting", subject: event.subject });
    expect((sent.organiser as { address: string }).address).toBe(event.organizer.emailAddress.address);
    expect((sent.attendees as unknown[]).length).toBe(event.attendees.length);
  });
});

describe("T-SEND-02 FR-004, P-12 attachments are never sent", () => {
  it("fr_004 an email with attachments sends no attachment name or content", async () => {
    const itemId = EMAIL_ITEM();
    const name = "SYNTHETIC-ATTACHMENT-NAME-7731.pdf";
    const content = "SYNTHETIC-ATTACHMENT-CONTENT-7731";
    system.changeMailMessage(U1, referenceOf(itemId), (message) => {
      message.attachments = [{
        "@odata.type": "#microsoft.graph.fileAttachment", id: "synthetic-attachment-1", name, contentType: "application/pdf", size: content.length,
        isInline: false, contentBytes: Buffer.from(content).toString("base64"),
      }] as typeof message.attachments;
    });
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    const text = JSON.stringify([sentRequests(system), captureFieldLog(system)]);
    for (const secret of [name, content, Buffer.from(content).toString("base64"), "SYNTHETIC-ATTACHMENT"]) expect(text).not.toContain(secret);
    expect(text).not.toMatch(/attachment/i);
  });
});

describe("T-SEND-03 FR-004, DEC-F020-05 a long body is cut as written", () => {
  const withBody = (itemId: string, content: string) =>
    system.changeMailMessage(U1, referenceOf(itemId), (message) => { message.body = { contentType: "text", content } as typeof message.body; });

  it("fr_004 40,000 characters are cut at 32,000 and say so", async () => {
    const itemId = EMAIL_ITEM();
    const body = Array.from({ length: 40_000 }, (_, index) => String.fromCharCode(97 + (index % 26))).join("");
    withBody(itemId, body);
    expect((await openAndRequest(system, U1, itemId)).status).toBe(200);
    const sent = the(sentRequests(system));
    expect([String(sent.body).length, sent.bodyCut]).toEqual([MOST_BODY_SENT, true]);
    expect(body.startsWith(String(sent.body))).toBe(true);
  });

  it("fr_004 32,000 characters are sent whole with bodyCut false", async () => {
    const itemId = EMAIL_ITEM();
    const body = "b".repeat(MOST_BODY_SENT);
    withBody(itemId, body);
    expect((await openAndRequest(system, U1, itemId)).status).toBe(200);
    const sent = the(sentRequests(system));
    expect([sent.body, sent.bodyCut]).toEqual([body, false]);
  });

  it("fr_004 the cut counts characters as they are written, so it never stops inside an escape", async () => {
    const itemId = EMAIL_ITEM();
    // Each double quote is written as two characters (\"), so 32,000 as written is 16,000 quotes: the cut never leaves half of one.
    const body = '"'.repeat(20_000);
    withBody(itemId, body);
    expect((await openAndRequest(system, U1, itemId)).status).toBe(200);
    const sent = the(sentRequests(system));
    expect(writtenLength(String(sent.body))).toBeLessThanOrEqual(MOST_BODY_SENT);
    expect(String(sent.body)).toBe('"'.repeat(16_000));
    expect(sent.bodyCut).toBe(true);
  });
});

describe("T-SEND-04 FR-003, P-07 a matched meeting whose user has opted out", () => {
  it("fr_003 gives `opted_out`: no calendar read, no assistant call, one AI query entry `not_sent_opted_out`", async () => {
    // A matched item is one that calendar matching offered (F-018); the inbox meetings of the pack were saved by hand.
    expect((await runOverHttp(system, ENGAGER01)).body, "matching ran").toMatchObject({ state: "ran" });
    const matched = storedItemsOf(system, ENGAGER01).find((row) => originOf(row) === "matched");
    expect(matched, "matching offered a meeting").toBeDefined();
    const itemId = String(matched?.srih_captureitemid);
    await matchingAs(system, ENGAGER01).set("off");
    const token = await system.tokenFor(ENGAGER01);
    await openItem(system, token, itemId);
    const reads = calendarRequests(system).length;
    const reply = await requestProposal(system, token, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ proposalState: "opted_out", values: [] });
    expect(calendarRequests(system), "no calendar read").toHaveLength(reads);
    expect(mockCalls(system), "no assistant call").toHaveLength(0);
    expect(the(queryEntriesOf(system, itemId)).srih_detail).toBe("aiOutcome=not_sent_opted_out");
    expect(the(await queryEventsOf(system, itemId)).detail).toContain("step=not_sent_opted_out;door=capture");
    expect(logRowsOf(system, itemId)).toHaveLength(0);
  });
});

describe("T-SEND-05 FR-004, FS-CAP-07 pasted notes are never sent", () => {
  it.each(["CAP-NOTE-GOOD", "CAP-NOTE-FAIR", "CAP-NOTE-POOR", "CAP-NOTE-LONG"])("fr_004 %s gives `not_for_notes`, sends no note text and writes one entry", async (noteId) => {
    const writer = await captureUserOn(system, noteWriter());
    const added = await addNote(writer, noteText(noteId));
    expect(added.status, added.text).toBe(201);
    const itemId = added.body.itemId as string;
    const reply = await openAndRequest(system, writer.userId, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ proposalState: "not_for_notes", values: [] });
    expect(mockCalls(system), "no assistant call").toHaveLength(0);
    expect(JSON.stringify([sentRequests(system), captureFieldLog(system)])).not.toContain(noteText(noteId).slice(0, 30));
    expect(the(queryEntriesOf(system, itemId)).srih_detail).toBe("aiOutcome=not_sent_note");
    expect(logRowsOf(system, itemId)).toHaveLength(0);
  });

  it("fr_004 F-018's confirm and dismiss of a note still work after the door has answered `not_for_notes`", async () => {
    await system.runInternalPeopleSync();
    const writer = await captureUserOn(system, noteWriter());
    const [first, second] = [await addNote(writer, noteText("CAP-NOTE-GOOD")), await addNote(writer, noteText("CAP-NOTE-FAIR"))];
    for (const added of [first, second]) await requestProposal(system, writer.token, added.body.itemId as string);

    const toConfirm = await writer.open(first.body.itemId as string);
    const confirmed = await writer.confirmWith(toConfirm.body.id, toConfirm.body.version, noteConfirmBody(writer.userId, toConfirm));
    expect(confirmed.status, confirmed.text).toBe(201);
    const toDismiss = await writer.open(second.body.itemId as string);
    const dismissed = await writer.dismiss(toDismiss.body.id, toDismiss.body.version);
    expect(dismissed.status, dismissed.text).toBe(200);
  });
});

describe("source gone FR-003 an original that can no longer be read as the user", () => {
  const screens = readFileSync("specs/020-ai-capture-inbound/contracts/ai-capture-screens-ui.md", "utf8");

  it("fr_003 an email deleted at the source gives `source_gone`, no call, the words of the screen and one entry", async () => {
    const itemId = EMAIL_ITEM();
    const token = await system.tokenFor(U1);
    await openItem(system, token, itemId);
    system.removeMailMessage(U1, referenceOf(itemId));
    const reply = await requestProposal(system, token, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ proposalState: "source_gone", values: [] });
    expect(captureCalls(system)).toHaveLength(0);
    expect(screens).toContain("The original is not available, so there are no AI suggestions");
    expect(the(queryEntriesOf(system, itemId)).srih_detail).toBe("aiOutcome=source_gone");
  });

  it("fr_003 a meeting deleted at the source gives `source_gone` too", async () => {
    const itemId = MEETING_ITEM();
    const token = await system.tokenFor(U2);
    await openItem(system, token, itemId);
    expect(await system.outlook.calendar.mock.removeEvent(system.outlook.calendar.runId, U2, referenceOf(itemId)), "the meeting was there").toBe(true);
    const reply = await requestProposal(system, token, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ proposalState: "source_gone", values: [] });
    expect(mockCalls(system)).toHaveLength(0);
    expect(the(queryEntriesOf(system, itemId)).srih_detail).toBe("aiOutcome=source_gone");
  });
});
