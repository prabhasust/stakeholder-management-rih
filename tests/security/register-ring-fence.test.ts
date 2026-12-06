// F-014 T015 (TS-05; FR-002, FR-020, NFR-RF-01, FS-ACC-03, FS-ACC-04, SC-001): the register's ring fence on the
// started system, for each seeded user of the register answer key.
// - Canary sweep: every register read door is called over the whole pack (list, search, every person and organisation
//   page, every organisation's people list, every reference list). The register canary (FR-030, on a retail-facing
//   person) reaches no user who may not open its record, and reaches at least one who may (the sweep is not vacuous).
//   `checkDuplicates` joined the sweep at T019; `getOrganisationTree` joins at T026.
// - A direct link to a hidden record gives the same 404 body as a random id.
// - Totals and filter values count visible rows only: a search's count is its visible cards; the organisation filter
//   with a hidden organisation gives the same empty page as an unknown id.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { PATHS } from "../support/register-pack";
import {
  allCards, keyUsers, problemWithoutRequestId, REFERENCE_LISTS, registerDoors, seedTable, sweepProfilePath, userMayOpen, type SeedRow,
} from "../support/register-doors";
import { registerWrites } from "../support/register-writes";

let system: StartedSystem;
// The sweep calls every door for every key user, so the backend's rate limit is raised for it (sweepProfilePath).
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const CANARY = (JSON.parse(readFileSync(PATHS.registerPlan, "utf8")) as { canary: { phrase: string } }).canary.phrase;

const unique = (rows: SeedRow[]) => [...new Map(rows.map((row) => [row.id, row])).values()];
const organisations = () => unique(seedTable("accounts"));
const people = () => unique(seedTable("contacts"));

/** The seed row that carries the register canary. */
function canaryRow(): SeedRow {
  const row = people().find((candidate) => JSON.stringify(candidate.row).includes(CANARY));
  if (!row) throw new Error(`No seeded person carries ${CANARY}.`);
  return row;
}

/** Every reply one user gets from the six register read doors over the whole pack, as one text. */
async function everythingSeenBy(hubUserId: string): Promise<string> {
  const token = await system.tokenFor(hubUserId);
  const replies: unknown[] = [];
  replies.push(await allCards(system, token, { includeArchived: true }));
  for (const keyword of [CANARY, String(canaryRow().row.fullname)]) {
    replies.push((await registerDoors.searchStakeholders(system, token, { keyword, includeArchived: true })).text);
  }
  for (const person of people()) replies.push((await registerDoors.getPersonRecord(system, token, person.id)).text);
  for (const organisation of organisations()) {
    replies.push((await registerDoors.getOrganisationRecord(system, token, organisation.id)).text);
    replies.push((await registerDoors.listOrganisationPeople(system, token, organisation.id, { includeArchived: true, pageSize: 100 })).text);
  }
  for (const list of REFERENCE_LISTS) replies.push((await registerDoors.listReferenceValues(system, token, list, { includeRetired: true })).text);
  // T019: the duplicate check, asked about the canary person by name under their organisation and by work email, and
  // about every organisation by its name.
  const canary = canaryRow().row;
  replies.push((await registerWrites.checkDuplicates(system, token, {
    kind: "person", fullName: String(canary.fullname), organisation: String(canary._parentcustomerid_value),
  })).text);
  if (typeof canary.emailaddress1 === "string") {
    replies.push((await registerWrites.checkDuplicates(system, token, { kind: "person", workEmail: canary.emailaddress1 })).text);
  }
  for (const organisation of organisations()) {
    replies.push((await registerWrites.checkDuplicates(system, token, { kind: "organisation", name: String(organisation.row.name).slice(0, 200) })).text);
  }
  return JSON.stringify(replies);
}

describe("TS-05 the register's ring fence (FR-002, NFR-RF-01)", () => {
  it("nfr_rf_01 the canary sweep finds 0 canaries outside their scope, and the canary reaches a user who may open it", async () => {
    const leaks: string[] = [];
    let reachedAllowedUser = false;
    for (const user of keyUsers()) {
      const seen = await everythingSeenBy(user);
      const mayOpen = userMayOpen(user, canaryRow());
      if (!mayOpen && seen.includes(CANARY)) leaks.push(user);
      if (mayOpen && seen.includes(CANARY)) reachedAllowedUser = true;
    }
    expect(leaks).toEqual([]);
    expect(reachedAllowedUser).toBe(true);
  }, 600_000);

  it("fs_acc_04 a direct link to any hidden person or organisation is the same 404 as a random id", async () => {
    for (const user of keyUsers()) {
      const token = await system.tokenFor(user);
      const missingPerson = problemWithoutRequestId(await registerDoors.getPersonRecord(system, token, randomUUID()));
      const missingOrganisation = problemWithoutRequestId(await registerDoors.getOrganisationRecord(system, token, randomUUID()));
      for (const person of people().filter((row) => !userMayOpen(user, row))) {
        const reply = await registerDoors.getPersonRecord(system, token, person.id);
        expect(reply.status, `${user} ${person.id}`).toBe(404);
        expect(problemWithoutRequestId(reply), `${user} ${person.id}`).toEqual(missingPerson);
      }
      for (const organisation of organisations().filter((row) => !userMayOpen(user, row))) {
        const page = await registerDoors.getOrganisationRecord(system, token, organisation.id);
        expect(page.status, `${user} ${organisation.id}`).toBe(404);
        expect(problemWithoutRequestId(page), `${user} ${organisation.id}`).toEqual(missingOrganisation);
        const peopleList = await registerDoors.listOrganisationPeople(system, token, organisation.id);
        const missingPeople = await registerDoors.listOrganisationPeople(system, token, randomUUID());
        expect(peopleList.status, `${user} ${organisation.id} people`).toBe(missingPeople.status);
        expect(problemWithoutRequestId(peopleList), `${user} ${organisation.id} people`).toEqual(problemWithoutRequestId(missingPeople));
      }
    }
  }, 600_000);

  it("fr_002 the organisation filter with a hidden organisation gives the same empty page as an unknown id", async () => {
    for (const user of keyUsers()) {
      const hidden = organisations().find((row) => !userMayOpen(user, row));
      if (!hidden) continue;
      const token = await system.tokenFor(user);
      const filtered = await registerDoors.listStakeholders(system, token, { organisation: hidden.id });
      const unknown = await registerDoors.listStakeholders(system, token, { organisation: randomUUID() });
      expect(filtered.status, user).toBe(200);
      expect(filtered.body.cards, user).toEqual([]);
      expect(filtered.body, user).toEqual(unknown.body);
    }
  }, 120_000);

  it("fr_002 a search's count is its visible cards only, and every card is one the user may open", async () => {
    for (const user of keyUsers()) {
      const token = await system.tokenFor(user);
      const reply = await registerDoors.searchStakeholders(system, token, { keyword: String(canaryRow().row.lastname), includeArchived: true });
      expect(reply.status, user).toBe(200);
      expect(reply.body.count, user).toBe(reply.body.cards.length);
      for (const card of reply.body.cards as Array<{ id: string }>) {
        const row = [...people(), ...organisations()].find((candidate) => candidate.id === card.id);
        expect(row !== undefined && userMayOpen(user, row), `${user} ${card.id}`).toBe(true);
      }
    }
  }, 120_000);
});
