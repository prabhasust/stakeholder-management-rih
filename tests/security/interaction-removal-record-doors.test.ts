// F-016 T041 (FR-035, SC-013, FR-023, Story 11 scenario 5; Constitution P7): F-013's generic record doors are a second way
// to an interaction, so they follow the same two rules as F-016's own doors. A soft-deleted or archived interaction is the
// one 404 by id and is on no list or search, even when archived records are asked for. The stored source link is returned
// by none of them: "View source" is the only way to a source.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { allListPages, callBackend, recordDoor, searchDoor } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { problemWithoutRequestId } from "../support/interaction-doors";
import { creators, interactionWrites, newInteractionBody, storedVersionOf } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const NO_SUCH_ID = "00000000-0000-4000-8000-00000000dead";
const inNetwork = (hubUserId: string) => seededUsers().find((user) => user.hubUserId === hubUserId)!.scopes.includes("network");
const holderOf = (role: "se_lead" | "data_steward") => seededUsers().find((user) => user.roles.includes(role) && user.scopes.includes("network"))!.hubUserId;

/** A new confirmed interaction, then removed by the holder of that kind's right; `reader` is that holder's token. */
async function removedInteraction(role: "se_lead" | "data_steward", removal: "soft-deleted" | "archived") {
  const owner = creators().find(inNetwork)!;
  const ownerToken = await system.tokenFor(owner);
  const subject = `Removed ${randomUUID().slice(0, 8)}`;
  const created = await interactionWrites.create(system, ownerToken, newInteractionBody(owner, { subject }));
  const id = String(created.body.id);
  expect((await interactionWrites.confirm(system, ownerToken, id, { version: String(created.body.version) })).status).toBe(200);
  const reader = await system.tokenFor(holderOf(role));
  const removed = await interactionWrites.remove(system, reader, id, { removal }, { version: storedVersionOf(system, id) });
  expect(removed.status, removed.text).toBe(200);
  return { id, subject, reader };
}

describe.each([
  ["se_lead", "soft-deleted"],
  ["data_steward", "archived"],
] as const)("fr_035 F-013's generic doors after %s removes an interaction as %s", (role, removal) => {
  it("fr_035 the record door answers the one 404 of a missing record", async () => {
    const target = await removedInteraction(role, removal);

    const reply = await recordDoor(system, target.reader, "interaction", target.id, ["subject"]);
    const missing = await recordDoor(system, target.reader, "interaction", NO_SUCH_ID, ["subject"]);

    expect(reply.status, reply.text).toBe(404);
    expect(problemWithoutRequestId(reply)).toEqual(problemWithoutRequestId(missing));
  }, 120_000);

  it("fr_035 sc_013 the list with includeArchived=true and the search do not hold it", async () => {
    const target = await removedInteraction(role, removal);

    const listed = (await allListPages(system, target.reader, "interaction", { fields: ["subject"], includeArchived: true, pageSize: 100 })).flat();
    const found = await searchDoor(system, target.reader, "interaction", { keyword: target.subject, fields: ["subject"] });

    expect(listed.length).toBeGreaterThan(0);
    expect(listed.map((row) => row.id)).not.toContain(target.id);
    expect(listed.filter((row) => row.state === "archived")).toEqual([]);
    expect(found.status, found.text).toBe(200);
    expect(found.body.records).toEqual([]);
  }, 120_000);
});

describe("fr_023 F-013's generic doors never give the source link", () => {
  it("fr_023 list, record and search refuse sourceLink as a field, naming `fields`", async () => {
    const token = await system.tokenFor(holderOf("se_lead"));

    const replies = [
      await callBackend(system, token, "GET", "/api/v1/records/interaction?fields=subject,sourceLink"),
      await recordDoor(system, token, "interaction", NO_SUCH_ID, ["subject", "sourceLink"]),
      await searchDoor(system, token, "interaction", { keyword: "meeting", fields: ["subject", "sourceLink"] }),
    ];

    expect(replies.map((reply) => [reply.status, reply.body.field])).toEqual([[400, "fields"], [400, "fields"], [400, "fields"]]);
  });
});
