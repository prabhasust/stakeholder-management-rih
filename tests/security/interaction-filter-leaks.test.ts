// TS-09 negative cases (FR-011, FR-012, FS-ACC-03, RS-10): a filter or a filter choice must not tell a user about what
// they cannot read.
// - A role held only by a link hidden from the user finds nothing and is not offered.
// - A keyword that is only in the summary of an interaction the user may not open finds nothing.
// - A keyword that is only in a summary hidden from the user (the column setting) finds nothing.
// Each case first shows that a user who may read the thing does find it, so an empty answer means something.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, timelinePages, type TimelineEntryReply } from "../support/interaction-doors";
import { activeRole, interactionWrites, internalPersonOf, newInteractionBody } from "../support/interaction-writes";
import { isArchived, seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

function userWith(what: string, matches: (user: ReturnType<typeof seededUsers>[number]) => boolean): string {
  const found = seededUsers().find((user) => user.scopes.includes("network") && matches(user));
  if (!found) throw new Error(`No seeded network user is ${what}.`);
  return found.hubUserId;
}

/** Records and reads restricted network records. */
const writer = () => userWith("an engager cleared to restricted", (user) => user.roles.includes("engager") && user.clearance.network === "restricted");
/** Reads the network, but not at restricted level. */
const limited = () => userWith("cleared below restricted", (user) => user.roles.includes("engager") && user.clearance.network !== "restricted");
/** Reads the network at restricted level and does not hold the column profile. */
const withoutColumnProfile = () => userWith("without the column profile", (user) => user.roles.includes("data_steward") && !user.holdsColumnProfile);

const externalPeople = () => seedTable("contacts").filter((row) => !isArchived(row) && row.row.srih_persontype !== "internal");

/** A person both users may open who is on no seeded interaction, so their timeline holds only what a test adds. */
function personWithNoHistory(): SeedRow {
  const linked = new Set(seedTable("srih_links").map((link) => link.row._srih_person_value));
  const person = externalPeople().find((row) => !linked.has(row.id) && [writer(), limited(), withoutColumnProfile()].every((user) => userMayOpen(user, row)));
  if (!person) throw new Error("The seed holds no person without interactions that these users may open.");
  return person;
}

/** A person the writer may open and the limited user may not. */
function personHiddenFromLimited(): SeedRow {
  const person = externalPeople().find((row) => userMayOpen(writer(), row) && !userMayOpen(limited(), row));
  if (!person) throw new Error("The seed holds no person hidden from the limited user alone.");
  return person;
}

/** Creates a confirmed interaction as the writer and returns its id. */
async function confirmedInteraction(extra: Record<string, unknown>): Promise<string> {
  const token = await system.tokenFor(writer());
  const created = await interactionWrites.create(system, token, newInteractionBody(writer(), extra));
  expect(created.status, created.text).toBe(201);
  const confirmed = await interactionWrites.confirm(system, token, String(created.body.id), { version: String(created.body.version) });
  expect(confirmed.status, confirmed.text).toBe(200);
  return String(created.body.id);
}

/** The people of a new interaction: the person whose timeline is read, in one stakeholder role, and our own staff. */
const attendees = (personId: string) => [
  { person: personId, role: activeRole("stakeholder").id },
  { person: internalPersonOf(writer()).id, role: activeRole("client").id },
];

/** A word no seeded record holds. */
const newWord = () => `zq${randomUUID().replaceAll("-", "").slice(0, 12)}`;

async function entriesFor(user: string, personId: string, filters?: Record<string, string>): Promise<TimelineEntryReply[]> {
  return (await timelinePages(system, await system.tokenFor(user), { recordType: "person", recordId: personId }, 100, filters)).flat();
}
const idsFor = async (user: string, personId: string, filters?: Record<string, string>) => (await entriesFor(user, personId, filters)).map((entry) => entry.id);

async function choicesFor(user: string, personId: string): Promise<{ roles: string[]; people: string[]; types: string[]; text: string }> {
  const reply = await interactionDoors.getFilterChoices(system, await system.tokenFor(user), { recordType: "person", recordId: personId });
  expect(reply.status, reply.text).toBe(200);
  return {
    roles: reply.body.roles.map((role: { id: string }) => role.id),
    people: reply.body.people.map((person: { id: string }) => person.id),
    types: reply.body.types.map((type: { code: string }) => type.code),
    text: reply.text,
  };
}

describe("TS-09 a role held only by a hidden link (FR-011, FR-012)", () => {
  it("fs_acc_03 finds nothing and is not offered to a user who cannot see the link", async () => {
    const shown = personWithNoHistory().id;
    const hidden = personHiddenFromLimited().id;
    const hiddenRole = activeRole("stakeholder", [activeRole("stakeholder").id]).id;
    const id = await confirmedInteraction({ people: [...attendees(shown), { person: hidden, role: hiddenRole }] });

    expect(await idsFor(writer(), shown, { role: hiddenRole })).toEqual([id]);
    expect((await choicesFor(writer(), shown)).roles).toContain(hiddenRole);

    expect(await idsFor(limited(), shown), "the limited user may open the interaction itself").toEqual([id]);
    expect(await idsFor(limited(), shown, { role: hiddenRole })).toEqual([]);
    const choices = await choicesFor(limited(), shown);
    expect(choices.roles).toContain(activeRole("stakeholder").id);
    expect(choices.roles).not.toContain(hiddenRole);
    expect(choices.people).not.toContain(hidden);
  }, 120_000);
});

describe("TS-09 a keyword that is only in a summary the user cannot read (FR-011, FR-012)", () => {
  it("fs_acc_03 finds nothing when the interaction is above the user's level", async () => {
    system.records.reset();
    const shown = personWithNoHistory().id;
    const word = newWord();
    const id = await confirmedInteraction({ people: attendees(shown), sensitivity: "restricted", type: "briefing", fields: { summary: `Agreed ${word} for later.` } });

    expect(await idsFor(writer(), shown, { q: word })).toEqual([id]);

    expect(await idsFor(limited(), shown, { q: word })).toEqual([]);
    expect(await idsFor(limited(), shown)).toEqual([]);
    expect((await choicesFor(limited(), shown)).types).toEqual([]);
  }, 120_000);

  it("rs_10 finds nothing when the summary is hidden from the user, who still sees the interaction", async () => {
    system.records.reset();
    const shown = personWithNoHistory().id;
    const word = newWord();
    const id = await confirmedInteraction({ people: attendees(shown), fields: { summary: `Agreed ${word} for later.` } });
    expect(await idsFor(withoutColumnProfile(), shown, { q: word }), "found while the summary is readable").toEqual([id]);

    try {
      const row = system.records.readRows("srih_settings").find((candidate) => candidate.srih_key === "access.hiddenFields")!;
      const administrator = seededUsers().find((user) => user.roles.includes("hub_administrator"))!.hubUserId;
      const saved = await callBackend(system, await system.tokenFor(administrator), "PUT", "/api/v1/access/settings/access.hiddenFields", {
        body: { value: [...(JSON.parse(String(row.srih_value)) as string[]), "interaction.summary"] },
        headers: { "if-match": system.records.readVersion("srih_settings", String(row.srih_settingid))!, "idempotency-key": randomUUID() },
      });
      expect(saved.status, saved.text).toBe(200);

      const entries = await entriesFor(withoutColumnProfile(), shown);
      expect(entries.map((entry) => [entry.id, entry.summary])).toEqual([[id, null]]);
      expect(await idsFor(withoutColumnProfile(), shown, { q: word }), "the hidden summary is not searched").toEqual([]);
      expect(await idsFor(writer(), shown, { q: word }), "a holder of the column profile still finds it").toEqual([id]);
    } finally {
      system.records.reset();
    }
  }, 120_000);
});
