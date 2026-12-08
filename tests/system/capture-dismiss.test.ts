// Dismissing an item keeps only what stops it being offered again, and creates nothing (TS-22; FR-017, FS-CAP-04,
// IT-10). The version, the key and the owner are checked before anything is written.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { entitySetOf } from "../../connectors/record-store/mapping";
import type { TableName } from "../../packages/canonical-model/types";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf, keptValuesOf, storedItem, withoutCreateRight } from "../support/capture-calls";
import { ENGAGER01, itemsFor, meetingOf, runOverHttp } from "../support/capture-matching";
import { itemsNamed } from "../support/capture-pack-seeds";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const CREATED_BY_A_CONFIRM: TableName[] = ["interaction", "link", "person", "document"];
const rowCounts = () => CREATED_BY_A_CONFIRM.map((table) => system.records.readRows(entitySetOf(table)).length);

/** CAP-C14's meeting saved by its owner, opened, ready to dismiss. */
async function openedMeeting() {
  const user = await captureUserOn(system, ENGAGER01);
  const review = await user.saveAndOpen(meetingOf("CAP-C14"), "calendar-event");
  return { user, itemId: review.body.id as string, version: review.body.version as string };
}

describe("TS-22 what a dismiss leaves", () => {
  it("fr_017 keeps the minimum, creates nothing, and the meeting is not offered again", async () => {
    const { user, itemId, version } = await openedMeeting();
    const before = rowCounts();
    const reply = await user.dismiss(itemId, version);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.id).toBe(itemId);
    expect(reply.body.version).not.toBe(version);
    const row = storedItem(system, itemId);
    expect(keptValuesOf(row)).toEqual([]);
    expect(row).toMatchObject({ srih_status: "dismissed", srih_sourcetype: "calendar-event", srih_sourcereference: meetingOf("CAP-C14") });
    expect(rowCounts()).toEqual(before);

    const run = await runOverHttp(system, ENGAGER01);
    expect(run.body).toMatchObject({ state: "ran" });
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C14"))).toHaveLength(1);
  });

  it("fr_017 saving the same source again makes one new item", async () => {
    const { user, itemId, version } = await openedMeeting();
    await user.dismiss(itemId, version);
    const again = await user.save(meetingOf("CAP-C14"), "calendar-event");
    expect(again.status, again.text).toBe(201);
    expect(again.body.itemId).not.toBe(itemId);
    expect(itemsFor(system, ENGAGER01, meetingOf("CAP-C14")).map((row) => row.srih_status).sort()).toEqual(["dismissed", "new"]);
  });

  it("fr_017 CAP-C29 a note can be dismissed by a user who may not see notes, and its text goes", async () => {
    const seeded = itemsNamed("CAP-C29")[0];
    const user = await captureUserOn(system, String(seeded._srih_user_value));
    const itemId = String(seeded.srih_captureitemid);
    const review = await user.open(itemId);
    const reply = await user.dismiss(itemId, review.body.version);
    expect(reply.status, reply.text).toBe(200);
    expect(keptValuesOf(storedItem(system, itemId))).toEqual([]);
  });
});

describe("TS-22 what a dismiss refuses", () => {
  it("fr_041 another user's item is the same 404 as a made-up one", async () => {
    const other = await captureUserOn(system, firstOf("CAP-C01").userId);
    const foreignId = String(itemsNamed("CAP-C36")[0].srih_captureitemid);
    const foreign = await other.dismiss(foreignId, 'W/"1"');
    const missing = await other.dismiss(randomUUID(), 'W/"1"');
    expect([foreign.status, missing.status]).toEqual([404, 404]);
    expect({ ...foreign.body, requestId: "" }).toEqual({ ...missing.body, requestId: "" });
    expect(storedItem(system, foreignId).srih_status).toBe("new");
  });

  it.each([["confirmed"], ["dismissed"]])("fr_017 a %s item is item_closed", async (status) => {
    const seeded = itemsNamed("CAP-C34").find((row) => row.srih_status === status)!;
    const user = await captureUserOn(system, String(seeded._srih_user_value));
    const reply = await user.dismiss(String(seeded.srih_captureitemid), 'W/"1"');
    expect(reply.status, reply.text).toBe(409);
    expect(reply.body.field).toBe("item_closed");
  });

  it("fr_017 a version that is out of date is 412 and nothing is written", async () => {
    const { user, itemId } = await openedMeeting();
    const before = JSON.stringify(storedItem(system, itemId));
    const reply = await user.dismiss(itemId, 'W/"0"');
    expect(reply.status, reply.text).toBe(412);
    expect(JSON.stringify(storedItem(system, itemId))).toBe(before);
  });
});

describe("a repeat of a dismiss", () => {
  it("fr_017 gives the same reply and changes nothing more", async () => {
    const { user, itemId, version } = await openedMeeting();
    const key = randomUUID();
    const first = await user.dismiss(itemId, version, key);
    const repeat = await user.dismiss(itemId, version, key);
    expect([repeat.status, repeat.body]).toEqual([200, first.body]);
  });

  it("fr_018 is refused and logged once the capture right is gone", async () => {
    const { user, itemId, version } = await openedMeeting();
    const key = randomUUID();
    expect((await user.dismiss(itemId, version, key)).status).toBe(200);
    await withoutCreateRight(ENGAGER01, async () => {
      const repeat = await user.dismiss(itemId, version, key);
      expect(repeat.status, repeat.text).toBe(403);
      expect(repeat.body.id).toBeUndefined();
      expect(system.records.accessLogRows().some((row) => row.srih_requestid === repeat.requestId)).toBe(true);
    });
  });

  it("fr_041 with the same key from another user is their own not found", async () => {
    const { user, itemId, version } = await openedMeeting();
    const key = randomUUID();
    await user.dismiss(itemId, version, key);
    const other = await captureUserOn(system, firstOf("CAP-C01").userId);
    const reply = await other.dismiss(itemId, version, key);
    expect(reply.status, reply.text).toBe(404);
    expect(reply.body.id).toBeUndefined();
  });
});
