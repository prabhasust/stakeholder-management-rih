// T041 (TS-08; threat T-04, FR-009, FS-ACC-03): the lens is only an extra condition on list doors. A record the user may open opens by
// its id whatever role was chosen: every interaction a key surface lists under a role, and every one the role takes out of the list
// (listed under All contexts and not under the role), opens with 200. The interaction page is a read by id, and it takes no lens: an
// attempt to pass one is refused as an unknown parameter, never silently used.
// Early warning on the mock only (T-14): the evidence for access rules comes from real services.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { roleLensKey } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { hubIdOfItem, hubIdOfRole } from "../support/role-lens-ids";
import { userOfProfile } from "../support/role-lens-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-04 the lens never decides whether a record opens", () => {
  it("fr_009 interactions the role takes out of a timeline still open by id, and a lens on the by-id door is refused", async () => {
    // LS-02 surfaces: the timeline of a person, listed under All contexts ({}) and under a chosen role.
    const entry = roleLensKey().entries.find((one) => one.caseKey === "RL-TWO-ROLES-MEETING")!;
    const surfaces = (entry.surfaces ?? []).filter((surface) => surface.surface === "LS-02");
    const all = surfaces.find((surface) => Object.keys(surface.choice).length === 0)!;
    const lensed = surfaces.filter((surface) => Object.keys(surface.choice).length > 0);
    expect(lensed.length, "lensed timeline surfaces").toBeGreaterThan(0);
    const taken = [...new Set(lensed.flatMap((surface) => all.listed.filter((item) => !surface.listed.includes(item))))].filter((item) => item.includes("INT"));
    expect(taken.length, "interactions a role takes out of a list").toBeGreaterThan(0);
    const token = await system.tokenFor(userOfProfile(entry.user));
    for (const item of taken) {
      const open = await callBackend(system, token, "GET", `/api/v1/interactions/${hubIdOfItem(item)}`, {});
      expect(open.status, `${item}: ${open.text}`).toBe(200);
    }
    const first = hubIdOfItem(taken[0]);
    const withLens = await callBackend(system, token, "GET", `/api/v1/interactions/${first}?externalRole=${hubIdOfRole("Owner")}`, {});
    expect(withLens.status, withLens.text).toBe(400);
  }, 120_000);
});
