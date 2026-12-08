// F-016 CR-F016-08 (accepted at the PR gate, 8 Dec 2026; FR-013, FR-016, FR-028): `listInteractionTypes` also tells the
// new-interaction form the teams and sensitivity levels the signed-in user may create in, and the text fields hidden
// from them. Each is the caller's own; the save door still decides every create.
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

const LEVELS = ["general", "sensitive", "restricted"];
interface Choices { creationChoices: Array<{ team: string; sensitivities: string[] }>; hiddenFields: string[] }

describe("FR-013 what a new interaction may be", () => {
  it("fr_013 each user is offered only teams they hold, up to their own clearance, and nothing if they may not create", async () => {
    for (const hubUserId of oneUserPerRoleSet()) {
      const user = seededUsers().find((one) => one.hubUserId === hubUserId)!;
      if (user.roles.length === 0) continue;
      const reply = await callBackend(system, await system.tokenFor(hubUserId), "GET", "/api/v1/interactions/types", {});
      expect(reply.status, reply.text).toBe(200);
      expect(interactionContractErrors("InteractionTypeList", reply.body)).toEqual([]);
      const clearance = user.clearance as Record<string, string | undefined>;
      const expected = creators().includes(hubUserId)
        ? ["network", "retail-facing"].filter((team) => clearance[team] !== undefined)
          .map((team) => ({ team, sensitivities: LEVELS.slice(0, LEVELS.indexOf(clearance[team]!) + 1) }))
        : [];
      const body = reply.body as unknown as Choices;
      expect(body.creationChoices, user.roles.join()).toEqual(expected);
      expect(body.hiddenFields.includes("stakeholderViews"), user.roles.join()).toBe(!user.holdsColumnProfile);
    }
  }, 120_000);
});
