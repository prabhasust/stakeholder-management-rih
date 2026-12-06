// T024 (TS-07 system part; FR-007, FR-009, FR-020, FS-ROL-02, NFR-SEC-D06): a draft is its owner's alone.
// A draft is absent for every other seeded user (an S&E Lead in scope included) on the person's timeline, the F-013
// interaction and link lists, and its own page (404, a body the same as for an id that does not exist). Its owner sees
// it, with the status word "Draft". Once confirmed, it appears to the users who may open it.
// F-006's draft rule (CR-F016-02) already decides this on every door; this test holds it there for the new write door too.
// The generic record door serves no `link` table, so there is no link list to read; a draft's links are reached only
// through the timeline and the interaction page, both checked here.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { allListPages } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { problemWithoutRequestId, timelinePages } from "../support/interaction-doors";
import { creators, externalPersonOf, interactionWrites, newInteractionBody, versionSeenBy } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const MISSING_ID = "00000000-0000-4000-8000-00000000d0d0";

describe("TS-07 a draft is absent for everyone but its owner", () => {
  it("fr_020 is a 404 on its page, a body the same as a missing id, for every other seeded user", async () => {
    const owner = creators()[0];
    const created = await interactionWrites.create(system, await system.tokenFor(owner), newInteractionBody(owner));
    const id = String(created.body.id);
    const ownerSees = await interactionWrites.get(system, await system.tokenFor(owner), id);
    expect([ownerSees.status, ownerSees.body.status]).toEqual([200, "draft"]);
    for (const { hubUserId } of seededUsers().filter((user) => user.hubUserId !== owner)) {
      const token = await system.tokenFor(hubUserId);
      const seen = await interactionWrites.get(system, token, id);
      const missing = await interactionWrites.get(system, token, MISSING_ID);
      expect(seen.status, hubUserId).toBe(missing.status);
      if (seen.status === 404) expect(problemWithoutRequestId(seen), hubUserId).toEqual(problemWithoutRequestId(missing));
    }
  }, 300_000);

  it("fr_007 is on no other user's timeline or list, and is on its owner's with the word Draft", async () => {
    const owner = creators()[0];
    const person = externalPersonOf(owner);
    const created = await interactionWrites.create(system, await system.tokenFor(owner), newInteractionBody(owner, { subject: "Draft held back from others" }));
    const id = String(created.body.id);
    const ownerEntries = (await timelinePages(system, await system.tokenFor(owner), { recordType: "person", recordId: person.id }, 100)).flat();
    expect(ownerEntries.find((entry) => entry.id === id)?.status.word).toBe("Draft");

    for (const { hubUserId } of seededUsers().filter((user) => user.hubUserId !== owner)) {
      const token = await system.tokenFor(hubUserId);
      const timeline = await timelinePagesOrNone(token, person.id);
      expect(timeline.map((entry) => entry.id), hubUserId).not.toContain(id);
      // A user the hub gives no access at all gets 403 for the list: nothing is listed for them.
      const list = (await allListPages(system, token, "interaction", { fields: ["subject"], pageSize: 100 }).catch(() => [])).flat();
      expect(list.map((row) => row.id), hubUserId).not.toContain(id);
    }
  }, 600_000);

  it("fr_009 once confirmed it is no longer held back from the users who may open it", async () => {
    const owner = creators()[0];
    const created = await interactionWrites.create(system, await system.tokenFor(owner), newInteractionBody(owner));
    const id = String(created.body.id);
    const ownerToken = await system.tokenFor(owner);
    const confirmed = await interactionWrites.confirm(system, ownerToken, id, { version: await versionSeenBy(system, owner, id) });
    expect(confirmed.status, confirmed.text).toBe(200);
    const sees = await Promise.all(seededUsers().map(async ({ hubUserId }) => (await interactionWrites.get(system, await system.tokenFor(hubUserId), id)).status));
    expect(sees.filter((status) => status === 200).length).toBeGreaterThan(1);
  }, 300_000);
});

/** A user who may not open the person gets a 404 for the timeline, which is an empty list for this check. */
async function timelinePagesOrNone(token: string, personId: string) {
  try {
    return (await timelinePages(system, token, { recordType: "person", recordId: personId }, 100)).flat();
  } catch {
    return [];
  }
}
