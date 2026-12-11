// F-034 T018 (T-AACC-05, T-AACC-06; FR-018, US4-s7, US4-s8): an administrator write repeated with the same
// Idempotency-Key changes once and answers the same; a repeat after the caller lost the administrator mapping is
// refused; a save on a stale version is 412 and changes nothing. Written before the doors exist (T028). Synthetic
// data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { withAdministratorRoleRemoved } from "../helpers/saas-system";
import { adminDoors, usersWithRole } from "../support/admin-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const administrator = () => usersWithRole("hub_administrator")[0];
const staleDays = async (token: string) => (await adminDoors.listAdminSettings(system, token)).body.settings.find((setting: { key: string }) => setting.key === "stale.days");

describe("T-AACC-05 the Idempotency-Key", () => {
  it("us4_s8 the same change twice with one key stores one change and gives the same reply", async () => {
    const token = await system.tokenFor(administrator());
    const key = randomUUID();
    const first = await adminDoors.changeAdminSetting(system, token, "stale.days", "64", { key, version: (await staleDays(token)).version });
    const repeat = await adminDoors.changeAdminSetting(system, token, "stale.days", "64", { key, version: (await staleDays(token)).version });
    expect([first.status, repeat.status]).toEqual([200, 200]);
    expect(repeat.body).toEqual(first.body);
  });

  it("us4_s8 a repeat after the administrator mapping is removed is 403, not the kept reply", async () => {
    const token = await system.tokenFor(administrator());
    const key = randomUUID();
    const version = (await staleDays(token)).version;
    expect((await adminDoors.changeAdminSetting(system, token, "stale.days", "65", { key, version })).status).toBe(200);
    await withAdministratorRoleRemoved(system, async () => {
      const repeat = await adminDoors.changeAdminSetting(system, token, "stale.days", "65", { key, version });
      expect([repeat.status, repeat.body?.type]).toEqual([403, "urn:srih:problem:not_allowed"]);
    });
  });
});

describe("T-AACC-06 a second administrator saving on a stale version", () => {
  it("us4_s7 answers 412 and changes nothing", async () => {
    const token = await system.tokenFor(administrator());
    const stale = (await staleDays(token)).version;
    expect((await adminDoors.changeAdminSetting(system, token, "stale.days", "66", { version: stale })).status).toBe(200);
    const second = await adminDoors.changeAdminSetting(system, token, "stale.days", "67", { version: stale });
    expect(second.status).toBe(412);
    expect((await staleDays(token)).value).toEqual(66);
  });
});
