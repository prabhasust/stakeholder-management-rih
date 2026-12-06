// F-050 T013 (FS-ACC-03, FS-ACC-04, FS-ACC-05, T-03, T-04, T-05; NFR-RF-01): for every seeded user, the card view and the
// trust object of F-050 give a record the user may open, and refuse one the user may not. The expectation is F-006's
// rule applied to the records seed (`userMayOpen`), the same one the register tests use, never the code under test.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { keyUsers, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";
import { DESIGN_SYSTEM_SURFACES } from "./ring-fencing-surfaces";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isExternalPerson = (row: SeedRow) => row.row.srih_persontype !== "internal" && row.row.srih_persontype !== 1 && row.row.statecode !== 1;

describe("the surface list names F-050's surfaces", () => {
  it("fs_acc_10 each surface has a role rule, a test and builtBy F-050", () => {
    expect(DESIGN_SYSTEM_SURFACES.map((surface) => surface.id).sort()).toEqual(["preview-card", "register-card-view", "style-guide-route", "trust-strip"]);
    for (const surface of DESIGN_SYSTEM_SURFACES) {
      expect(surface.builtBy).toBe("F-050");
      expect(surface.roleRule.length, surface.id).toBeGreaterThan(20);
      expect(surface.checkedBy.length, surface.id).toBeGreaterThan(5);
    }
  });
});

describe("the card view and the trust object, one grant and one refusal for each seeded user", () => {
  it("fs_acc_03 each user is given a record they may open, with a card and trust, and refused one they may not, as one 404", async () => {
    for (const user of keyUsers()) {
      const token = await system.tokenFor(user);
      const people = seedTable("contacts").filter(isExternalPerson);
      const granted = people.find((row) => userMayOpen(user, row));
      const refused = people.find((row) => !userMayOpen(user, row));
      expect(granted, `${user} may open a person`).toBeDefined();

      const card = await callBackend(system, token, "GET", `/api/v1/register/people/${granted!.id}?view=card`);
      expect(card.status, `${user} card grant`).toBe(200);
      expect(card.body.trust.whoCanSee.length, `${user} trust`).toBeGreaterThan(0);
      const record = await callBackend(system, token, "GET", `/api/v1/register/people/${granted!.id}`);
      expect(record.body.trust, `${user} record trust`).toEqual(card.body.trust);

      if (refused === undefined) continue; // this user may open every person in the seed: no refusal case exists for them
      for (const suffix of ["?view=card", ""]) {
        const reply = await callBackend(system, token, "GET", `/api/v1/register/people/${refused.id}${suffix}`);
        expect(reply.status, `${user} refusal ${suffix}`).toBe(404);
        expect(reply.text, `${user} refusal ${suffix}`).not.toMatch(/trust|whoCanSee|displayName/);
      }
    }
  }, 180_000);

  it("t_05 a reply the user may have never names the ring fence", async () => {
    for (const user of keyUsers()) {
      const token = await system.tokenFor(user);
      const row = seedTable("contacts").filter(isExternalPerson).find((candidate) => userMayOpen(user, candidate))!;
      const reply = await callBackend(system, token, "GET", `/api/v1/register/people/${row.id}?view=card`);
      expect(reply.text, user).not.toMatch(/"scope"|network-and-retail-facing|retail-facing|hub-wide/i);
    }
  }, 120_000);

  it("fs_acc_04 the organisation card is refused the same way", async () => {
    for (const user of keyUsers()) {
      const token = await system.tokenFor(user);
      const organisations = seedTable("accounts").filter((row) => row.row.statecode !== 1);
      const refused = organisations.find((row) => !userMayOpen(user, row));
      const granted = organisations.find((row) => userMayOpen(user, row));
      expect((await callBackend(system, token, "GET", `/api/v1/register/organisations/${granted!.id}?view=card`)).status, `${user} grant`).toBe(200);
      if (refused !== undefined) {
        expect((await callBackend(system, token, "GET", `/api/v1/register/organisations/${refused.id}?view=card`)).status, `${user} refusal`).toBe(404);
      }
    }
  }, 120_000);
});
