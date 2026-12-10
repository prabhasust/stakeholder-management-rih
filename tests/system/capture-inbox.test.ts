// The capture inbox lists the signed-in user's own new items and counts only those (TS-18; FR-013, FR-041, FR-045).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf, storedItemsOf } from "../support/capture-calls";
import { itemsNamed, notes } from "../support/capture-pack-seeds";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

interface Summary { id: string; sourceType: string; title: string; date: string; marks: string[] }

const idsOf = (items: Summary[]) => items.map((item) => item.id);
const seededIds = (caseId: string) => itemsNamed(caseId).map((row) => String(row.srih_captureitemid));

describe("TS-18 the inbox list", () => {
  it("fr_013 CAP-C35 holds the lead's 3 meetings and 2 emails and no one else's", async () => {
    const lead = await captureUserOn(system, firstOf("CAP-C35").userId);
    const reply = await lead.get("/items");
    expect(reply.status, reply.text).toBe(200);
    const items = reply.body.items as Summary[];
    expect(idsOf(items).sort()).toEqual(seededIds("CAP-C35").sort());
    expect(items.map((item) => item.sourceType).sort()).toEqual(["calendar-event", "calendar-event", "calendar-event", "email", "email"]);
    expect(reply.text).not.toContain(seededIds("CAP-C36")[0]);
    expect(Object.keys(items[0]).sort()).toEqual(["date", "id", "marks", "sourceType", "title"]);
    expect(reply.body.nextCursor).toBeUndefined();
  });

  it("fr_013 lists the newest item first", async () => {
    const user = await captureUserOn(system, firstOf("CAP-C01").userId);
    const first = await user.save(firstOf("CAP-C01").reference);
    const second = await user.save(firstOf("CAP-C05").reference);
    const items = (await user.get("/items")).body.items as Summary[];
    expect(idsOf(items).indexOf(second.body.itemId)).toBeLessThan(idsOf(items).indexOf(first.body.itemId));
    expect(items.find((item) => item.id === second.body.itemId)?.marks).toEqual(["automatic_reply"]);
  });

  it("fr_013 pages through every item once, with a cursor that is the user's own", async () => {
    const lead = await captureUserOn(system, firstOf("CAP-C35").userId);
    const pages: Summary[][] = [];
    let cursor: string | undefined;
    do {
      const reply = await lead.get(`/items?pageSize=2${cursor ? `&cursor=${cursor}` : ""}`);
      expect(reply.status, reply.text).toBe(200);
      pages.push(reply.body.items as Summary[]);
      cursor = reply.body.nextCursor as string | undefined;
    } while (cursor !== undefined && pages.length < 10);
    expect(idsOf(pages.flat()).sort()).toEqual(seededIds("CAP-C35").sort());

    const next = (await lead.get("/items?pageSize=2")).body.nextCursor as string;
    const other = await captureUserOn(system, firstOf("CAP-C36").userId);
    const refused = await other.get(`/items?pageSize=2&cursor=${next}`);
    expect(refused.status).toBe(400);
    expect(refused.body.field).toBe("cursor");
  });

  it("fr_042 a note item is titled by the day it was added, and its text is not in the list", async () => {
    const owner = itemsNamed("CAP-C29")[0];
    const reply = await (await captureUserOn(system, String(owner._srih_user_value))).get("/items");
    const note = (reply.body.items as Summary[]).find((item) => item.id === owner.srih_captureitemid);
    expect(note?.title, reply.text).toMatch(/^Notes added \d{1,2} [A-Z][a-z]{2,3} \d{4}$/);
    expect(reply.text).not.toContain(notes().find((entry) => entry.noteId === "CAP-NOTE-FAIR")!.text.slice(0, 20));
  });

  it("fr_017 CAP-C34 a confirmed or dismissed item is not listed", async () => {
    for (const row of itemsNamed("CAP-C34")) {
      const items = (await (await captureUserOn(system, String(row._srih_user_value))).get("/items")).body.items as Summary[];
      expect(idsOf(items).includes(String(row.srih_captureitemid))).toBe(row.srih_status === "new");
    }
  });
});

describe("TS-18 the count", () => {
  it("fr_013 is the user's own new items, the lead included", async () => {
    const userId = firstOf("CAP-C35").userId;
    const reply = await (await captureUserOn(system, userId)).get("/items/count");
    expect(reply.body, reply.text).toEqual({ newCount: 5, more: false });
    expect(storedItemsOf(system, userId).filter((row) => row.srih_status === "new")).toHaveLength(5);
  });
});
