// T024 (TS-20 system part; FR-009, FR-010): upcoming and history are split by the clock at the time of the read.
// - An interaction later than now (including one later today) is in "Upcoming"; any other is in "History".
// - When the clock passes it, the next read puts it in History (nothing is kept from the earlier read).
// - A future draft is in Upcoming for its owner only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { timelinePages } from "../support/interaction-doors";
import { timelineIdsOf } from "../support/interaction-surfaces";
import { creators, externalPersonOf, interactionWrites, newInteractionBody, versionSeenBy } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const owner = () => creators()[0];

async function groupOf(user: string, personId: string, id: string): Promise<string | undefined> {
  const entries = (await timelinePages(system, await system.tokenFor(user), { recordType: "person", recordId: personId }, 100)).flat();
  return entries.find((entry) => entry.id === id)?.group;
}

async function newInteractionAt(occurredAt: Date): Promise<{ id: string; personId: string }> {
  const user = owner();
  const reply = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user, { occurredAt: occurredAt.toISOString() }));
  expect(reply.status, reply.text).toBe(201);
  await confirmIt(String(reply.body.id));
  return { id: String(reply.body.id), personId: externalPersonOf(user).id };
}

async function confirmIt(id: string): Promise<void> {
  const reply = await interactionWrites.confirm(system, await system.tokenFor(owner()), id, { version: await versionSeenBy(system, owner(), id) });
  expect(reply.status, reply.text).toBe(200);
}

describe("TS-20 upcoming and history follow the clock", () => {
  it("fr_009 a later time is Upcoming, an earlier time is History, and passing the time moves it on the next read", async () => {
    const soonAt = Date.now() + 15_000;
    const soon = await newInteractionAt(new Date(soonAt));
    const past = await newInteractionAt(new Date(Date.now() - 3_600_000));
    expect(await groupOf(owner(), soon.personId, soon.id)).toBe("upcoming");
    expect(await groupOf(owner(), past.personId, past.id)).toBe("history");
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, soonAt + 500 - Date.now())));
    expect(await groupOf(owner(), soon.personId, soon.id)).toBe("history");
  }, 120_000);

  it("fr_009 a time later today is Upcoming, not History", async () => {
    // One minute ahead is later on day T unless the run is in the last minute of the day; then an hour ahead is the same day too.
    const later = await newInteractionAt(new Date(Date.now() + 60_000));
    expect(await groupOf(owner(), later.personId, later.id)).toBe("upcoming");
  }, 60_000);

  it("fr_007 a future draft is in Upcoming for its owner only", async () => {
    const user = owner();
    const reply = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user, { occurredAt: new Date(Date.now() + 86_400_000).toISOString() }));
    const id = String(reply.body.id);
    const personId = externalPersonOf(user).id;
    expect(await groupOf(user, personId, id)).toBe("upcoming");
    for (const { hubUserId } of seededUsers().filter((candidate) => candidate.hubUserId !== user)) {
      // In neither group: the ids of the whole timeline, both groups, do not hold it.
      expect(await timelineIdsOf(system, await system.tokenFor(hubUserId), personId), hubUserId).not.toContain(id);
    }
  }, 300_000);
});
