// Pasted notes (TS-27; FR-025, FR-042, FS-CAP-07): one note is one waiting item holding the whole text; a user without
// the column profile stores nothing; and confirming carries the text into the interaction's notes.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, keptValuesOf, storedItem, storedItemsOf, withoutCreateRight } from "../support/capture-calls";
import { addNote, noteConfirmBody, noteText, noteWriter, withoutColumnProfile } from "../support/capture-notes";
import { caseOf, itemsNamed } from "../support/capture-pack-seeds";
import { storedInteraction } from "../support/interaction-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const writer = () => captureUserOn(system, noteWriter());
const NOTE = noteText("CAP-NOTE-GOOD");

describe("TS-27 adding notes", () => {
  it.each(["CAP-NOTE-GOOD", "CAP-NOTE-FAIR", "CAP-NOTE-POOR", "CAP-NOTE-LONG"])(
    "fr_025 %s makes one waiting note item that holds the whole text", async (noteId) => {
      const user = await writer();
      const text = noteText(noteId);
      const added = await addNote(user, text);
      expect(added.status, added.text).toBe(201);
      expect(added.body).toEqual({ outcome: "created", itemId: expect.any(String) });
      expect(storedItem(system, added.body.itemId)).toMatchObject({
        srih_sourcetype: "note", srih_status: "new", srih_notetext: text, _srih_user_value: user.userId,
      });
    });

  it("fr_025 the pack's long note is at least 500 words", () => {
    expect(noteText("CAP-NOTE-LONG").split(/\s+/).length).toBeGreaterThanOrEqual(500);
  });

  it("fr_025 4,000 characters are accepted and 4,001 are refused with the limit, storing nothing", async () => {
    const user = await writer();
    expect((await addNote(user, "a".repeat(4_000))).status).toBe(201);
    const before = storedItemsOf(system, user.userId).length;
    const refused = await addNote(user, "a".repeat(4_001));
    expect([refused.status, refused.body.field, refused.body.detail])
      .toEqual([400, "notes_too_long", "Notes can be up to 4,000 characters."]);
    expect(storedItemsOf(system, user.userId)).toHaveLength(before);
  });

  it("fr_025 text of spaces only is not a note", async () => {
    const refused = await addNote(await writer(), "   \n  ");
    expect([refused.status, refused.body.field], refused.text).toEqual([400, "text"]);
  });

  it("fr_042 CAP-C28 a user without the column profile is refused and nothing is stored", async () => {
    const [{ userId }] = caseOf("CAP-C28").users;
    const before = storedItemsOf(system, userId).length;
    const refused = await addNote(await captureUserOn(system, userId), NOTE);
    expect([refused.status, refused.body.field, refused.body.detail], refused.text)
      .toEqual([403, "notes_not_allowed", "Your role cannot add notes."]);
    expect(storedItemsOf(system, userId)).toHaveLength(before);
  });

  it("fr_025 a repeat with the same key gives the first reply and one item", async () => {
    const user = await writer();
    const key = randomUUID();
    const first = await addNote(user, NOTE, key);
    const again = await addNote(user, NOTE, key);
    expect(again.body).toEqual(first.body);
    expect(storedItemsOf(system, user.userId).filter((row) => row.srih_notetext === NOTE)).toHaveLength(1);
  });
});

describe("TS-27 the kept reply never skips the access check (P7)", () => {
  it("fr_042 a repeat after the user loses the column profile is 403 with no item id", async () => {
    const user = await writer();
    const key = randomUUID();
    const first = await addNote(user, NOTE, key);
    await withoutColumnProfile(system, user.userId, async () => {
      const again = await addNote(user, NOTE, key);
      expect([again.status, again.body.field], again.text).toEqual([403, "notes_not_allowed"]);
      expect(again.text).not.toContain(first.body.itemId);
      const logged = system.records.accessLogRows().filter((row) => row.srih_requestid === again.requestId);
      expect(logged.map((row) => row.srih_outcome)).toEqual(["refused"]);
    });
  });

  it("fr_040 a repeat after the user loses the capture role is 403 with no item id", async () => {
    const user = await writer();
    const key = randomUUID();
    const first = await addNote(user, NOTE, key);
    await withoutCreateRight(user.userId, async () => {
      const again = await addNote(user, NOTE, key);
      expect([again.status, again.body.field], again.text).toEqual([403, "capture"]);
      expect(again.text).not.toContain(first.body.itemId);
    });
  });

  it("fr_025 the same key and text from another user makes their own item", async () => {
    const other = caseOf("CAP-C08").users.map((entry) => entry.userId).find((userId) => userId !== noteWriter())!;
    const key = randomUUID();
    const mine = await addNote(await writer(), NOTE, key);
    const theirs = await addNote(await captureUserOn(system, other), NOTE, key);
    expect(theirs.status, theirs.text).toBe(201);
    expect(theirs.body.itemId).not.toBe(mine.body.itemId);
  });
});

describe("TS-27 the review, the confirm and the dismiss of a note", () => {
  it("fr_025 the review shows the text, and leaves the type for the user to choose", async () => {
    const user = await writer();
    const review = await user.open((await addNote(user, NOTE)).body.itemId);
    expect(review.body, review.text).toMatchObject({
      sourceType: "note", noteText: NOTE, interactionType: null, canConfirm: true, people: [],
    });
    expect(review.body.title).toBe("Pasted notes");
    expect((await user.get(`/items/${review.body.id}/source`)).body).toEqual({ outcome: "no_source" });
  });

  it("fr_042 confirming carries the text into the interaction's notes, with source type note and no link", async () => {
    const user = await writer();
    const review = await user.open((await addNote(user, NOTE)).body.itemId);
    const confirmed = await user.confirmWith(review.body.id, review.body.version, noteConfirmBody(user.userId, review));
    expect(confirmed.status, confirmed.text).toBe(201);
    const interaction = storedInteraction(system, confirmed.body.interactionId)!;
    expect(interaction).toMatchObject({ notes: NOTE, sourceType: "note" });
    expect(interaction.sourceLink || "").toBe("");
    expect(keptValuesOf(storedItem(system, review.body.id))).toEqual([]);
  });

  it("fr_042 notes the user edited before confirming are the ones kept", async () => {
    const user = await writer();
    const review = await user.open((await addNote(user, NOTE)).body.itemId);
    const body = { ...noteConfirmBody(user.userId, review), fields: { notes: "Tidied before saving." } };
    const confirmed = await user.confirmWith(review.body.id, review.body.version, body);
    expect(confirmed.status, confirmed.text).toBe(201);
    expect(storedInteraction(system, confirmed.body.interactionId)!.notes).toBe("Tidied before saving.");
  });

  it("fr_017 dismissing removes the text", async () => {
    const user = await writer();
    const review = await user.open((await addNote(user, NOTE)).body.itemId);
    expect((await user.dismiss(review.body.id, review.body.version)).status).toBe(200);
    expect(keptValuesOf(storedItem(system, review.body.id))).toEqual([]);
  });

  it("fr_042 CAP-C29 a masked note cannot be confirmed and can be dismissed", async () => {
    const [{ userId }] = caseOf("CAP-C29").users;
    const itemId = String(itemsNamed("CAP-C29")[0].srih_captureitemid);
    const user = await captureUserOn(system, userId);
    const review = await user.open(itemId);
    expect(review.body, review.text).toMatchObject({ noteText: null, canConfirm: false });
    expect(review.body.marks).toContain("note_masked");
    const refused = await user.confirmWith(itemId, review.body.version, noteConfirmBody(userId, review));
    expect([refused.status, refused.body.field], refused.text).toEqual([403, "note_masked"]);
    expect(storedItem(system, itemId).srih_status).toBe("new");
    expect((await user.dismiss(itemId, review.body.version)).status).toBe(200);
    expect(keptValuesOf(storedItem(system, itemId))).toEqual([]);
  });
});
