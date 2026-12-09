// Pasted notes are opinion text (TS-26; FR-042, NFR-PRV-04): they are in no list, count, message, security event, audit
// entry or log line; each reply that holds them has its one access-log entry; and with the log down none is given.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn } from "../support/capture-calls";
import { addNote, noteWriter, withoutColumnProfile } from "../support/capture-notes";

/** Words nothing else in the pack holds, so finding any of them anywhere means the note leaked. */
const NOTE_MARKER_SENTENCE = "Zanzibar quokka remarked that the pelican timetable is optimistic.";
const logLines: string[] = [];

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: (line) => { logLines.push(line); } }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const entriesOf = (requestId: string) => system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);

async function writtenNote() {
  const user = await captureUserOn(system, noteWriter());
  const added = await addNote(user, NOTE_MARKER_SENTENCE);
  expect(added.status, added.text).toBe(201);
  return { user, added, itemId: added.body.itemId as string };
}

describe("TS-26 where the note text never appears", () => {
  it("fr_042 no list, count, add reply, refusal, event, access-log entry or log line holds it", async () => {
    const { user, added, itemId } = await writtenNote();
    const list = await user.get("/items");
    const count = await user.get("/items/count");
    expect(list.body.items.map((item: { id: string }) => item.id)).toContain(itemId);
    const review = await user.open(itemId);
    const refused = await user.confirmWith(itemId, review.body.version, { type: "meeting" });
    await user.dismiss(itemId, review.body.version);
    const events = await system.hubSecurityEvents();
    for (const [where, text] of Object.entries({
      "the add reply": added.text, "the list": list.text, "the count": count.text, "a refusal": refused.text,
      "the security events": JSON.stringify(events), "the access log": JSON.stringify(system.records.accessLogRows()),
      "the log lines": logLines.join("\n"),
    })) {
      expect(text, where).not.toContain("quokka");
    }
  });
});

describe("TS-26 every reply that holds the text is logged first", () => {
  it("fr_042 one review writes one access-log entry naming the item", async () => {
    const { user, itemId } = await writtenNote();
    const review = await user.open(itemId);
    expect(review.body.noteText).toBe(NOTE_MARKER_SENTENCE);
    const entries = entriesOf(review.requestId);
    expect(entries).toHaveLength(1);
    expect(String(entries[0].srih_recordids)).toContain(itemId);
  });

  it("fr_042 with the access log down the review is 503 log_unavailable and holds no text", async () => {
    const { user, itemId } = await writtenNote();
    system.records.setAccessLogWritable(false);
    const review = await user.open(itemId);
    system.records.setAccessLogWritable(true);
    expect(review.status, review.text).toBe(503);
    expect(review.body).toMatchObject({ type: "urn:srih:problem:log_unavailable" });
    expect(review.text).not.toContain("quokka");
  });

  it("fr_042 without the column profile the text is null and the item says it is hidden", async () => {
    const { user, itemId } = await writtenNote();
    await withoutColumnProfile(system, user.userId, async () => {
      const review = await user.open(itemId);
      expect(review.body, review.text).toMatchObject({ noteText: null, canConfirm: false });
      expect(review.body.marks).toContain("note_masked");
      expect(review.text).not.toContain("quokka");
    });
  });
});
