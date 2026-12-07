// F-016 T051 (TS-07, TS-15, TS-25; FR-010, FR-016, FR-020, FR-035, SC-002, SC-006, SC-013): drafts, removed
// interactions, opinion text and hidden people, on every surface those scenarios name, for every seeded user
// (tests/support/interaction-surfaces.ts lists the surfaces; "absent" means the same reply as before the interaction
// existed).
// Each part also shows that the surfaces do change for a user who may see the interaction, so their silence means
// something. Two cannot be shown that way: the linked lists hold commitments, issues, risks and documents but never an
// interaction, and no record door serves links.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { recordDoor, searchDoor } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors } from "../support/interaction-doors";
import {
  directReads, expectAsIfNeverAdded, newSubject, newSurfaceInteraction, newSurfaceWorld, surfacesOf,
  type KeptReply, type SurfaceWorld,
} from "../support/interaction-surfaces";
import { internalPersonOf, interactionWrites, storedVersionOf } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
const logLines: string[] = [];
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: (line: string) => { logLines.push(line); } }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const users = () => seededUsers().map((user) => user.hubUserId);
const holdsColumnProfile = (hubUserId: string) => seededUsers().find((user) => user.hubUserId === hubUserId)!.holdsColumnProfile;
const holderOf = (role: "se_lead" | "data_steward") => seededUsers().find((user) => user.roles.includes(role) && user.scopes.includes("network"))!.hubUserId;

/** Each user's surfaces, as they are now. */
async function everyonesSurfaces(who: readonly string[], world: SurfaceWorld, subject: string) {
  const seen = new Map<string, Record<string, KeptReply>>();
  for (const user of who) seen.set(user, await surfacesOf(system, await system.tokenFor(user), world, subject));
  return seen;
}

/** The surfaces that must change for a user who may see a confirmed interaction. */
const SHOW_A_CONFIRMED_ONE = [
  "person timeline", "organisation timeline", "internal person timeline", "person filter choices", "organisation filter choices", "record list", "record search",
  "person page (Roles seen, linked lists)", "organisation page (last contact, linked lists)", "organisation people", "stakeholder cards (last contact)",
];
const changedSurfaces = (before: Record<string, KeptReply>, now: Record<string, KeptReply>) =>
  Object.keys(now).filter((surface) => JSON.stringify(now[surface]) !== JSON.stringify(before[surface]));

async function confirmAsOwner(world: SurfaceWorld, draft: { id: string; version: string }) {
  const reply = await interactionWrites.confirm(system, await system.tokenFor(world.owner), draft.id, { version: draft.version });
  expect(reply.status, reply.text).toBe(200);
}

describe("TS-07 a draft is shown and counted nowhere for anyone but its owner (FR-020, SC-002)", () => {
  it("sc_002 every surface and the direct link are as before the draft for every other seeded user; confirming it changes them", async () => {
    const world = await newSurfaceWorld(system);
    const subject = newSubject();
    const others = users().filter((user) => user !== world.owner);
    const before = await everyonesSurfaces([...others, world.owner], world, subject);

    const draft = await newSurfaceInteraction(system, world, { subject });
    for (const user of others) await expectAsIfNeverAdded(system, user, world, { id: draft.id, subject, before: before.get(user)! });

    // The owner is shown the draft, and it still counts for nothing: no role seen and no last contact.
    const own = await surfacesOf(system, await system.tokenFor(world.owner), world, subject);
    expect(changedSurfaces(before.get(world.owner)!, own)).toEqual([
      "person timeline", "organisation timeline", "internal person timeline", "person filter choices", "organisation filter choices", "record list", "record search",
    ]);
    expect(JSON.stringify(own["person timeline"])).toContain("\"word\":\"Draft\"");

    await confirmAsOwner(world, draft);
    const lead = holderOf("se_lead");
    const confirmed = await surfacesOf(system, await system.tokenFor(lead), world, subject);
    expect(changedSurfaces(before.get(lead)!, confirmed)).toEqual(SHOW_A_CONFIRMED_ONE);
  }, 600_000);
});

describe.each([
  ["se_lead", "soft-deleted"],
  ["data_steward", "archived"],
] as const)("TS-25 an interaction %s has %s is shown and counted nowhere (FR-035, SC-013)", (role, removal) => {
  it("sc_013 every surface and the direct link are as before it existed, for every seeded user", async () => {
    const world = await newSurfaceWorld(system);
    const subject = newSubject();
    const before = await everyonesSurfaces(users(), world, subject);
    const draft = await newSurfaceInteraction(system, world, { subject });
    await confirmAsOwner(world, draft);
    const holder = holderOf(role);
    const holderToken = await system.tokenFor(holder);
    expect(changedSurfaces(before.get(holder)!, await surfacesOf(system, holderToken, world, subject))).toEqual(SHOW_A_CONFIRMED_ONE);

    const removed = await interactionWrites.remove(system, holderToken, draft.id, { removal }, { version: storedVersionOf(system, draft.id) });
    expect(removed.status, removed.text).toBe(200);

    for (const user of users()) await expectAsIfNeverAdded(system, user, world, { id: draft.id, subject, before: before.get(user)! });
  }, 600_000);
});

const NOTES = "OPINION-NOTES-5150 is the owner's view of the officer.";
const VIEWS = "OPINION-VIEWS-5151 is what the officer is thought to think.";
const OPINION_FIELDS = ["subject", "notes", "stakeholderViews"];

describe("TS-15 opinion text reaches no user without the column profile (FR-016, SC-006)", () => {
  it("sc_006 is on no surface, record door or search for them, and on no timeline, filter, page of the register or log for anyone", async () => {
    const world = await newSurfaceWorld(system);
    const subject = newSubject();
    const draft = await newSurfaceInteraction(system, world, { subject, fields: { summary: "Plain summary.", notes: NOTES, stakeholderViews: VIEWS } });
    await confirmAsOwner(world, draft);

    const own = await recordDoor(system, await system.tokenFor(world.owner), "interaction", draft.id, OPINION_FIELDS);
    expect(own.text, "a holder reads the text, so its absence elsewhere means something").toContain("OPINION-NOTES-5150");

    for (const user of users()) {
      const token = await system.tokenFor(user);
      // The lists, timelines, filter choices and register pages carry no opinion text for anyone, holder or not.
      expect(JSON.stringify(await surfacesOf(system, token, world, subject)), `${user} surfaces`).not.toContain("OPINION-");
      if (holdsColumnProfile(user)) continue;
      const others = [
        await recordDoor(system, token, "interaction", draft.id, OPINION_FIELDS),
        await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: world.person.id, filters: { q: "OPINION-NOTES-5150" } }),
      ];
      // A search for the words themselves finds nothing, so it cannot be used to test what the notes say.
      const byWords = await searchDoor(system, token, "interaction", { keyword: "OPINION-NOTES-5150", fields: ["subject"] });
      // An answer or a refusal; a failed or throttled read would hold no opinion text and so prove nothing.
      for (const reply of [...others, byWords]) expect([200, 403, 404], `${user} ${reply.text}`).toContain(reply.status);
      // A search that asks for the opinion fields by name is refused outright.
      const askingForThem = await searchDoor(system, token, "interaction", { keyword: subject, fields: OPINION_FIELDS });
      expect([400, 403], `${user} ${askingForThem.text}`).toContain(askingForThem.status);
      expect(askingForThem.text, user).not.toContain("OPINION-");
      // `directReads` makes the same check on its own three reads.
      expect(JSON.stringify([await directReads(system, token, draft.id), ...others.map((reply) => reply.text)]), user).not.toContain("OPINION-");
      expect(byWords.body.records ?? [], `${user} search by the opinion words`).toEqual([]);
    }
    expect(logLines.join("\n")).not.toContain("OPINION-");
    expect(JSON.stringify(system.records.requestLog())).not.toContain("OPINION-");
  }, 600_000);
});

describe("FR-010 a person the user may not open is nowhere on an interaction the user may open (SC-001)", () => {
  it("fr_010 no surface names, counts or leaves a gap for them", async () => {
    const world = await newSurfaceWorld(system);
    const subject = newSubject();
    const draft = await newSurfaceInteraction(system, world, { subject, withHiddenPerson: true });
    await confirmAsOwner(world, draft);
    const visibleIds = [world.person.id, internalPersonOf(world.owner).id].sort();
    const traces = [world.hidden.id, world.hidden.familyName, world.hiddenRole];

    let shownTheHiddenOne = 0;
    let shownTheOthersOnly = 0;
    for (const user of users()) {
      const token = await system.tokenFor(user);
      const page = await interactionWrites.get(system, token, draft.id);
      if (page.status !== 200) continue;
      const surfaces = await surfacesOf(system, token, world, subject);
      const mayOpenHidden = (await recordDoor(system, token, "person", world.hidden.id, ["fullName"])).status === 200;
      const everything = JSON.stringify([page.body, surfaces]);
      if (mayOpenHidden) {
        shownTheHiddenOne += 1;
        for (const surface of ["person timeline", "organisation timeline", "person filter choices", "organisation filter choices"]) {
          expect(JSON.stringify(surfaces[surface]), `${user} ${surface}`).toContain(world.hidden.id);
        }
        continue;
      }
      shownTheOthersOnly += 1;
      for (const trace of traces) expect(everything, `${user} ${trace}`).not.toContain(trace);
      const onPage = [...(page.body.people as Array<{ id: string }>), ...((page.body.peopleWithoutRole as Array<{ id: string }> | undefined) ?? [])];
      expect(onPage.map((person) => person.id).sort(), `${user} page`).toEqual(visibleIds);
      for (const surface of ["person timeline", "organisation timeline"]) {
        const [entry] = (surfaces[surface].body as { entries: Array<{ people: Array<{ id: string }> }> }).entries;
        expect(entry.people.map((person) => person.id).sort(), `${user} ${surface}`).toEqual(visibleIds);
      }
    }
    expect([shownTheHiddenOne > 0, shownTheOthersOnly > 0]).toEqual([true, true]);
  }, 600_000);
});
