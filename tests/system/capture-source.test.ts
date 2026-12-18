// The original beside the review is read live, as the user, and nothing of it is kept (TS-18 source part; FR-007,
// FR-014, FR-022). Each way it cannot be shown has its own outcome.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { plainTextOf } from "../../services/bff/src/capture/item-source";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { calendarRequests, captureUserOn, firstOf } from "../support/capture-calls";
import { ENGAGER01, meetingOf } from "../support/capture-matching";
import { eventsOf, itemsNamed, messagesOf } from "../support/capture-pack-seeds";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const itemRows = () => JSON.stringify(system.records.readRows("srih_captureitems"));

async function sourceOfSaved(userId: string, reference: string, sourceType = "email") {
  const user = await captureUserOn(system, userId);
  const itemId = (await user.save(reference, sourceType)).body.itemId as string;
  const before = itemRows();
  const reply = await user.get(`/items/${itemId}/source`);
  return { user, itemId, before, reply };
}

async function sourceOfSeeded(row: Record<string, unknown>) {
  const user = await captureUserOn(system, String(row._srih_user_value));
  return user.get(`/items/${String(row.srih_captureitemid)}/source`);
}

describe("an email's original", () => {
  it("fr_014 CAP-C01 gives the header, the body as text and every attachment, and keeps nothing", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const { reply, before } = await sourceOfSaved(userId, reference);
    const seeded = messagesOf("CAP-C01")[0].message;
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ outcome: "opened", subject: seeded.subject, from: seeded.from.emailAddress.name, openInOutlookUrl: null });
    expect(reply.body.bodyText).toContain("The depot transformer upgrade is to be sequenced after the winter peak review.");
    expect(reply.body.attachments).toHaveLength(seeded.attachments.length);
    expect(reply.body.attachments.map((file: { notSavedReason: string | null }) => file.notSavedReason).sort())
      .toEqual([null, "attached_item", "link", "too_large"].sort());
    expect(itemRows()).toBe(before);
  });

  it("fr_014 CAP-C33 says the email is gone", async () => {
    const reply = await sourceOfSeeded(itemsNamed("CAP-C33")[0]);
    expect(reply.body, reply.text).toEqual({ outcome: "source_gone" });
  });

  it("fr_030 a mail service that is down gives unavailable, not an error", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    const itemId = (await user.save(reference)).body.itemId as string;
    system.setMockFault(system.outlook.mail.runId, "down");
    const reply = await user.get(`/items/${itemId}/source`);
    system.setMockFault(system.outlook.mail.runId, "none");
    expect(reply.body, reply.text).toEqual({ outcome: "unavailable" });
  });

  it("fr_014 an HTML body is turned into text", () => {
    const html = "<html><head><style>p{color:red}</style></head><body><p>One &amp; two</p><script>alert(1)</script><div>&lt;b&gt;</div></body></html>";
    expect(plainTextOf({ format: "html", content: html })).toBe("One & two\n<b>");
    expect(plainTextOf({ format: "text", content: "<b>kept as typed</b>" })).toBe("<b>kept as typed</b>");
  });
});

describe("a meeting's and a note's original", () => {
  it("fr_014 an opted-in user sees the meeting", async () => {
    const { reply } = await sourceOfSaved(ENGAGER01, meetingOf("CAP-C14"), "calendar-event");
    const seeded = eventsOf("CAP-C14")[0].event;
    expect(reply.body, reply.text).toMatchObject({ outcome: "opened", subject: seeded.subject, openInOutlookUrl: null });
    expect(reply.body.bodyText).toContain("Please bring the revised feeder constraint map to this discussion.");
    expect(reply.body.start < reply.body.end).toBe(true);
  });

  it("fr_007 a user who is not opted in gets matching_off, and no calendar is read", async () => {
    const meeting = itemsNamed("CAP-C35").find((row) => row.srih_sourcetype === "calendar-event")!;
    const before = calendarRequests(system).length;
    const reply = await sourceOfSeeded(meeting);
    expect(reply.body, reply.text).toEqual({ outcome: "matching_off" });
    expect(calendarRequests(system)).toHaveLength(before);
  });

  it("fr_008 a meeting cancelled since it was saved is marked on the item", async () => {
    const user = await captureUserOn(system, ENGAGER01);
    const reference = meetingOf("CAP-C14");
    const itemId = (await user.save(reference, "calendar-event")).body.itemId as string;
    system.changeCalendarEvent(ENGAGER01, reference, (event) => { event.isCancelled = true; });
    const reply = await user.get(`/items/${itemId}/source`);
    const listed = (await user.get("/items")).body.items as Array<{ id: string; marks: string[] }>;
    system.changeCalendarEvent(ENGAGER01, reference, (event) => { event.isCancelled = false; });
    expect(reply.body.outcome, reply.text).toBe("opened");
    expect(listed.find((item) => item.id === itemId)?.marks).toEqual(["meeting_cancelled"]);
  });

  it("fr_014 a note has no source", async () => {
    const reply = await sourceOfSeeded(itemsNamed("CAP-C29")[0]);
    expect(reply.body, reply.text).toEqual({ outcome: "no_source" });
  });
});

describe("whose original", () => {
  it("fr_041 another user's item is the same 404 as a made-up one", async () => {
    const other = await captureUserOn(system, firstOf("CAP-C01").userId);
    const foreign = await other.get(`/items/${String(itemsNamed("CAP-C36")[0].srih_captureitemid)}/source`);
    const missing = await other.get(`/items/${randomUUID()}/source`);
    expect([foreign.status, missing.status]).toEqual([404, 404]);
    expect({ ...foreign.body, requestId: "" }).toEqual({ ...missing.body, requestId: "" });
  });

  it.each([["confirmed"], ["dismissed"]])("fr_017 a %s item is item_closed", async (status) => {
    const reply = await sourceOfSeeded(itemsNamed("CAP-C34").find((row) => row.srih_status === status)!);
    expect(reply.status, reply.text).toBe(409);
    expect(reply.body.field).toBe("item_closed");
  });
});
