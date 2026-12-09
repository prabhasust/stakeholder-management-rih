// F-016 T043 (FR-026, SC-009, Story 9 sc. 1 and 2; CR-F016-07): `listInteractionTypes` on the started system.
// - A user logging an interaction gets every active type, one the hub administrator has just added included, and no
//   retired one.
// - The hub administrator also gets the whole stored list and its version, and can change the list with them.
// - Nobody else gets the list's version or its retired types. A user with no role is refused.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionContractErrors } from "../support/interaction-doors";
import { creators } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";
import { oneUserPerRoleSet } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface TypeSetting { code: string; name: string; internalOnly: boolean; active: boolean }
interface TypeList { types: Array<{ code: string; name: string }>; setting?: { version: string; types: TypeSetting[] } }

const administrator = () => seededUsers().find((user) => user.roles.includes("hub_administrator"))!.hubUserId;

async function listAs(user: string) {
  return callBackend(system, await system.tokenFor(user), "GET", "/api/v1/interactions/types", {});
}

/** Changes the list the way an administrator would: on the whole list and version the door gave. */
async function changeTypes(change: (types: TypeSetting[]) => TypeSetting[]) {
  const { setting } = (await listAs(administrator())).body as TypeList;
  return callBackend(system, await system.tokenFor(administrator()), "PUT", "/api/v1/access/settings/interaction.types", {
    body: { value: change(setting!.types) }, headers: { "if-match": setting!.version, "idempotency-key": randomUUID() },
  });
}

const codesFor = async (user: string) => ((await listAs(user)).body as TypeList).types.map((type) => type.code);

describe("FR-026 the types a creator may pick", () => {
  it("fr_026 sc_009 a type the administrator adds is listed for a creator at once, and a retired one is not", async () => {
    const code = `site-visit-${randomUUID().slice(0, 8)}`;
    const added = await changeTypes((types) => [...types, { code, name: "Site visit", internalOnly: false, active: true }]);
    expect(added.status, added.text).toBe(200);
    const listed = await listAs(creators()[0]);
    expect(listed.status, listed.text).toBe(200);
    expect(interactionContractErrors("InteractionTypeList", listed.body)).toEqual([]);
    expect((listed.body as TypeList).types).toContainEqual({ code, name: "Site visit" });

    const retired = await changeTypes((types) => types.map((type) => (type.code === code ? { ...type, active: false } : type)));
    expect(retired.status, retired.text).toBe(200);
    expect(await codesFor(creators()[0])).not.toContain(code);
    // The seeded list holds one retired type from the start.
    expect(await codesFor(creators()[0])).not.toContain("fax");
  }, 120_000);

  it("fr_026 the administrator reads the whole list, retired types included, with its version", async () => {
    const body = (await listAs(administrator())).body as TypeList;
    expect(interactionContractErrors("InteractionTypeList", body)).toEqual([]);
    expect(body.setting!.version.length).toBeGreaterThan(0);
    expect(body.setting!.types).toContainEqual(expect.objectContaining({ code: "fax", active: false }));
  });

  it("fr_026 no other user gets the stored list or its version; a user with no role is refused 403", async () => {
    for (const hubUserId of oneUserPerRoleSet()) {
      const { roles } = seededUsers().find((user) => user.hubUserId === hubUserId)!;
      const reply = await listAs(hubUserId);
      if (roles.length === 0) {
        expect(reply.status, hubUserId).toBe(403);
        continue;
      }
      expect(reply.status, `${hubUserId} ${reply.text}`).toBe(200);
      expect("setting" in (reply.body as object), roles.join()).toBe(roles.includes("hub_administrator"));
    }
  }, 120_000);
});
