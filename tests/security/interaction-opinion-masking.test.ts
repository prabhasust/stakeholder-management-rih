// T021 (TS-15; FR-016, FS-DM-06, RS-10, NFR-PRV-04): notes and stakeholder views are opinion fields. A user without the
// column profile gets them as null and named in `maskedFields`; their text is in no response body to that user (raw body
// scan), and in no timeline entry, no other door's reply and no log line for any user.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, timelinePages } from "../support/interaction-doors";
import { sweepProfilePath } from "../support/register-doors";
import { creators, externalPersonOf, interactionWrites, newInteractionBody, seededInteractionOfKey } from "../support/interaction-writes";

const NOTES = "Opinion note OPINION-NOTES-7731 that only a column-profile holder may read.";
const VIEWS = "Opinion on views OPINION-VIEWS-9154 that only a column-profile holder may read.";

let system: StartedSystem;
const logLines: string[] = [];
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: (line: string) => { logLines.push(line); } }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const holders = () => seededUsers().filter((user) => user.holdsColumnProfile).map((user) => user.hubUserId);
const nonHolders = () => seededUsers().filter((user) => !user.holdsColumnProfile).map((user) => user.hubUserId);

/** A user who holds the column profile and may create, so the opinion text can be written and read back. */
const aHolderWhoCreates = () => creators().find((user) => holders().includes(user))!;

describe("TS-15 a user without the column profile never gets the opinion text", () => {
  it("fr_016 getInteraction gives null and names the fields in maskedFields; the text is in no body", async () => {
    const author = aHolderWhoCreates();
    expect(author, "a user with the column profile may create").toBeDefined();
    const created = await interactionWrites.create(system, await system.tokenFor(author), newInteractionBody(author, {
      fields: { summary: "Plain summary.", notes: NOTES, stakeholderViews: VIEWS },
    }));
    expect(created.status, created.text).toBe(201);
    const id = String(created.body.id);

    const own = await interactionWrites.get(system, await system.tokenFor(author), id);
    expect(own.status, own.text).toBe(200);
    expect((own.body.fields as Record<string, unknown>).notes).toBe(NOTES);
    expect((own.body.fields as Record<string, unknown>).stakeholderViews).toBe(VIEWS);

    // Confirmed interactions are the ones other users see; the author's draft is missing to them, so the seeded
    // interaction with the four text fields is the one the others are tried on.
    for (const user of nonHolders()) {
      const reply = await interactionWrites.get(system, await system.tokenFor(user), id);
      expect(JSON.stringify(reply.body), user).not.toContain("OPINION-");
      if (reply.status === 200) {
        expect((reply.body.fields as Record<string, unknown>).notes, user).toBeNull();
        expect((reply.body.fields as Record<string, unknown>).stakeholderViews, user).toBeNull();
        expect(reply.body.maskedFields as string[], user).toEqual(expect.arrayContaining(["notes", "stakeholderViews"]));
      }
    }
  }, 120_000);

  it("fr_016 on the seeded interaction with all four text fields, a user without the profile gets null for notes and views, and a holder gets the text", async () => {
    const seeded = seededInteractionOfKey("FOUR-FIELDS");
    let readers = 0;
    for (const user of seededUsers().map((candidate) => candidate.hubUserId)) {
      const reply = await interactionWrites.get(system, await system.tokenFor(user), seeded.id);
      if (reply.status !== 200) continue;
      readers += 1;
      const fields = reply.body.fields as Record<string, unknown>;
      const masked = reply.body.maskedFields as string[];
      if (holders().includes(user)) {
        expect(typeof fields.notes, user).toBe("string");
        expect(masked, user).not.toContain("notes");
      } else {
        expect([fields.notes, fields.stakeholderViews], user).toEqual([null, null]);
        expect(masked, user).toEqual(expect.arrayContaining(["notes", "stakeholderViews"]));
      }
    }
    expect(readers).toBeGreaterThan(1);
  }, 180_000);

  it("fr_016 the text is in no timeline entry for any user, and in no log line", async () => {
    const author = aHolderWhoCreates();
    const person = externalPersonOf(author).id;
    for (const user of seededUsers().map((candidate) => candidate.hubUserId).slice(0, 12)) {
      const pages = await timelinePages(system, await system.tokenFor(user), { recordType: "person", recordId: person }, 100);
      expect(JSON.stringify(pages), user).not.toContain("OPINION-");
      const choices = await interactionDoors.getTimeline(system, await system.tokenFor(user), { recordType: "person", recordId: person });
      expect(JSON.stringify(choices.body), user).not.toContain("OPINION-");
    }
    expect(logLines.join("\n")).not.toContain("OPINION-");
    expect(JSON.stringify(system.records.requestLog())).not.toContain("OPINION-");
  }, 180_000);
});
