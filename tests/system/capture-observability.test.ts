// F-018 T076 (FR-043, FR-024, BRU-12, NFR-AVL-11): the request id a caller sends reaches the mail, calendar, documents
// and records mock logs and the access log; each flow.failed alert says only which flow failed, why and when; and no
// log line, event or access-log entry holds a subject, an address, a file name or a note.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { confirmLetterBelowHttp, letterMessageId, letterName, openedLetterEmail } from "../support/capture-attachments";
import { calendarRequests, captureUserOn, confirmBodyOf, firstOf, mailRequests } from "../support/capture-calls";
import { ENGAGER01, meetingOf } from "../support/capture-matching";
import { addNote, noteWriter } from "../support/capture-notes";

/** Marked texts, so any appearance in a log is certain to be a leak. */
const SUBJECT = `zq-subject-${randomUUID()}`;
const NOTE = `zq-note-${randomUUID()}`;

let system: StartedSystem;
/** Every line the backend and the connectors wrote while the calls below ran. */
const lines: string[] = [];
const replies: Record<string, DoorReply> = {};
let senderAddress = "";
let storeRequestIds: string[] = [];
let accessLog: Array<Record<string, unknown>> = [];

function captureOutput() {
  return [process.stdout, process.stderr].map((stream) => {
    const original = stream.write.bind(stream);
    return vi.spyOn(stream, "write").mockImplementation(((chunk: string | Uint8Array, ...rest: unknown[]) => {
      lines.push(...String(chunk).split("\n").filter((line) => line !== ""));
      return original(chunk as never, ...(rest as []));
    }) as typeof stream.write);
  });
}

beforeAll(async () => {
  system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true });
  await system.runInternalPeopleSync();
  const spies = captureOutput();

  // One email taken through save, review, original and confirm keeping its letter, each with its own request id.
  const { userId, reference } = firstOf("CAP-C01");
  system.changeMailMessage(userId, letterMessageId(), (message) => {
    message.subject = SUBJECT;
    senderAddress = (message.from as { emailAddress: { address: string } }).emailAddress.address;
  });
  const user = await captureUserOn(system, userId);
  replies.save = await user.save(reference, "email", { requestId: randomUUID() });
  replies.review = await user.post(`/items/${replies.save.body.itemId}/review`, undefined, {}, randomUUID());
  replies.source = await user.get(`/items/${replies.save.body.itemId}/source`, randomUUID());
  const headers = { "idempotency-key": randomUUID(), "if-match": replies.review.body.version };
  replies.confirm = await user.post(
    `/items/${replies.review.body.id}/confirm`, confirmBodyOf(replies.review, [letterName()]), headers, randomUUID(),
  );

  const attendee = await captureUserOn(system, ENGAGER01);
  replies.meeting = await attendee.save(meetingOf("CAP-C14"), "calendar-event", { requestId: randomUUID() });
  replies.note = await addNote(await captureUserOn(system, noteWriter()), NOTE);

  // Two failures that support hears about: three failed matching runs, and a file that could not be labelled.
  system.setMockFault(system.outlook.calendar.runId, "down");
  for (let run = 0; run < 3; run += 1) await attendee.post("/calendar-matching/runs", undefined, { "idempotency-key": randomUUID() });
  system.setMockFault(system.outlook.calendar.runId, "none");

  // Kept now, because the reset below empties the records mock before the letter is used a second time.
  storeRequestIds = system.records.requestLog().map((entry) => String(entry.requestIdentifier));
  accessLog = system.records.accessLogRows();
  system.records.reset();
  await system.runInternalPeopleSync();
  system.setMockFault(system.labels.runId, "down");
  await confirmLetterBelowHttp(system);
  system.setMockFault(system.labels.runId, "none");

  for (const spy of spies) spy.mockRestore();
}, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const mockIds = {
  mail: () => mailRequests(system).map((entry) => entry.requestId),
  calendar: () => calendarRequests(system).map((entry) => entry.requestId),
  documents: () => system.documents.requestLog().map((entry) => entry.requestId),
};

describe("T076 one request id through the mock logs and the access log (FR-043)", () => {
  it.each([
    ["save", 201, "mail"], ["source", 200, "mail"], ["confirm", 201, "mail"], ["confirm", 201, "documents"],
    ["meeting", 201, "calendar"],
  ] as const)("fr_043 %s (%i) sends its request id to the %s mock", (door, status, mock) => {
    const reply = replies[door];
    expect(reply.status, reply.text).toBe(status);
    expect(mockIds[mock]()).toContain(reply.requestId);
  });

  it.each(["save", "review", "source", "confirm", "meeting"])("fr_043 %s: the reply and the records mock carry the id", (door) => {
    const reply = replies[door];
    expect(reply.headers["x-request-id"]).toBe(reply.requestId);
    expect(storeRequestIds).toContain(reply.requestId);
  });

  // Only the requests that change something: reading a general item writes no entry (F-006 AM-11). The reads of
  // restricted and ring-fenced items are checked in tests/security/capture-access-log.test.ts.
  it.each(["save", "confirm", "meeting"])("fr_043 %s: its access-log entries carry the id", (door) => {
    const logged = accessLog.filter((row) => row.srih_requestid === replies[door].requestId);
    expect(logged, "access log entries with this id").not.toEqual([]);
  });
});

describe("T076 alerts and logs hold no content (BRU-12, FR-024)", () => {
  it("bru_12 each flow.failed alert says only the flow, the reason and the time", async () => {
    const alerts = (await system.hubSecurityEvents()).filter((event) => event.type === "flow.failed");
    const details = alerts.map((alert) => String(alert.detail));
    expect(details.sort()).toEqual([
      "step=calendar_unavailable;flowId=capture-matching", "step=label_not_applied;flowId=capture-attachment",
    ]);
    for (const alert of alerts) {
      expect(alert.detail).toMatch(/^step=[a-z_]+;flowId=[a-z_-]+$/);
      expect(Date.parse(alert.time)).not.toBeNaN();
      expect(Object.keys(alert.record ?? {}).sort()).toEqual(["id", "table"]);
    }
  });

  it("fr_024 no log line, event or access-log entry holds a subject, address, file name or note", async () => {
    expect(replies.note.status, replies.note.text).toBe(201);
    expect(lines.length).toBeGreaterThan(0);
    expect(senderAddress).toContain("@");
    const everything = [
      lines.join("\n"),
      JSON.stringify(await system.hubSecurityEvents()),
      JSON.stringify([...accessLog, ...system.records.accessLogRows()]),
    ].join("\n");
    for (const content of [SUBJECT, senderAddress, letterName(), NOTE]) expect(everything).not.toContain(content);
  });
});
