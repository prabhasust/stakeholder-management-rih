// F-032 T035, off expected-red at T107 (T-MCK-09; FR-034, FR-041, SIM-MCK-16; Story 8 scenario 9): the CON-04 access plant through a full run.
//
// F-032 adds no pack plant (the pack holds exactly 20, SDS 9.6). The plant read here is the base's PLANT-ACCESS-007, read only. Its item
// is a Teams seed item, not a record in the store, so a notification cannot be raised about it. ASSUMPTION (for the owner at G5): the run
// is made with a commitment held by a seeded hub user, and a second seeded hub user is the one who must be told nothing. Both are held
// inside this test. The question asked of the one kind of record the job raises a reminder for: does anything of the plant, or of that
// record, reach Teams, and does the in-hub entry reach only its permitted viewer?
//
// It depends on the SYS-006 notification delivery line of the integration catalogue, which is on this branch (owner commit ea234179).
// The first test checks the line is there, and says so in its own failure when it is not, so a run without it is recorded as
// expected-blocked and never as passing.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { raiseReminderFor, resetJobWorld, runSendJob, sendsToTeams, startJobWorld } from "../support/notification-job-world";
import { seedTable, userMayOpen, type SeedRow } from "../support/seed-rows";
import { con04Plants, readJson, readPack, readTeamsSeed } from "../support/teams-seed-files";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

const catalogueText = readFileSync("governance/semantics/integration-catalogue.yaml", "utf8");

describe("T-MCK-09 the SYS-006 delivery line is on this branch", () => {
  it("lists the notification delivery use (else this run is expected-blocked, not a pass)", () => {
    expect(catalogueText).toContain("the notification delivery use (F-032)");
  });
});

/**
 * The fixture of this test (pr feedback 5, item 1: F-032 adds no pack plant). A general Network commitment held by a seeded hub user,
 * who is the permitted viewer (the one told, its owner); and `other`, a second seeded hub user who owns nothing of it. The question is
 * the one a plant asks: "does the one who may open it get the entry, and the other get nothing, in Teams and in the hub?". A notification
 * goes to its recipient only, so the other gets no entry, no count and no Teams message (the ring-fence cases are in
 * notifications-ring-fence.test.ts). PLANT-ACCESS-007 is only read, for its values.
 */
function commitmentFor(): { record: SeedRow; viewer: string; other: string } {
  const hubUsers = Object.keys(system.recordsMock.run.tokens);
  const found = seedTable("srih_commitments").find((candidate) => {
    const owner = String(candidate.row._srih_responsibleperson_value);
    // General and in Network: the hub allows Teams for it, so the run shows both channels.
    const teamsAllowed = candidate.record.scope === "network" && candidate.record.sensitivity === "general";
    return teamsAllowed && hubUsers.includes(owner) && userMayOpen(owner, candidate);
  });
  if (!found) throw new Error("The seed holds no general Network commitment with a seeded owner.");
  const viewer = String(found.row._srih_responsibleperson_value);
  const other = hubUsers.find((userId) => userId !== viewer);
  if (other === undefined) throw new Error("The started system holds only one seeded hub user.");
  return { record: found, viewer, other };
}

describe("T-MCK-09 CON-04 access plants", () => {
  const plants = con04Plants();

  it("names the number of CON-04 plants and fails if any is short", () => {
    expect(plants.length, `the pack holds ${plants.length} CON-04 plants (1 today)`).toBeGreaterThanOrEqual(1);
  });

  it("is wired: the started system serves the Teams mock, the send job and the in-hub list", () => {
    expect(system.teamsMock.requestLog).toBeTypeOf("function");
    expect(system.background.service.runner.getJob("notification-send")).toBeDefined();
  });

  it("states what the plant requires: only its permitted viewer may open it, and the other user is not among its viewers", () => {
    // The plant requires that the hidden user may not open the record (FR-035). Asserted here on the plant's own permitted viewers, in the seed
    // and in the pack. The access rule itself cannot be asserted: both users are engagers in the Network scope, and F-006's rule lets such a user
    // open a General Network record (see the "not told" test below, and OI-F032-PLANT-ACCESS in implementation-notes.md).
    const seed = readTeamsSeed();
    for (const plant of plants) {
      const seeded = seed.records.find((record) => record.itemId === plant.itemId);
      expect(seeded, `${plant.plantId} is in the Teams seed`).toBeDefined();
      expect(seeded!.permittedViewers, `${plant.plantId} permitted viewers in the seed`).toEqual([plant.visibleTo]);
      expect(seeded!.permittedViewers, `${plant.plantId} the hidden user may not open it`).not.toContain(plant.hiddenFrom);
      const packed = readPack().items.find((item) => item.itemId === plant.itemId) as { permittedViewers?: string[] } | undefined;
      expect(packed?.permittedViewers, `${plant.plantId} permitted viewers in the pack`).toEqual([plant.visibleTo]);
    }
  });

  it("sends no plant value and no record fact to any recipient, and gives the in-hub entry only to the permitted viewer", async () => {
    const pack = readPack();
    for (const plant of plants) {
      const planted = readJson<{ items: Array<{ itemId: string; realInterfaceForm: Record<string, unknown> }> }>("data/synthetic/generated/pack.json")
        .items.find((item) => item.itemId === plant.itemId);
      expect(pack.items.some((item) => item.itemId === plant.itemId), `${plant.plantId} is in the pack`).toBe(true);
      // Every value the plant holds, and every value of the commitment the run is made with. None may reach Teams.
      const { record, viewer: viewerId, other: otherId } = commitmentFor();
      const raised = await raiseReminderFor(system, record);
      await runSendJob(system);
      const sent = JSON.stringify(system.teamsMock.requestLog());
      // The recipient's own id is how Teams addresses the message, so it is the one value that may appear.
      const values = [plant.itemId, plant.plantId, raised.id, record.id,
        ...Object.values(planted?.realInterfaceForm ?? {}), ...Object.values(record.row)]
        .filter((value): value is string => typeof value === "string" && value.length > 3 && value !== viewerId);
      for (const value of values) expect(sent, `${plant.plantId} value reached Teams: ${value}`).not.toContain(value);
      // The permitted viewer is told once, in Teams and in the hub; the other user is told nothing, anywhere.
      expect(sendsToTeams(system).map((entry) => entry.recipientId), plant.plantId).toEqual([viewerId]);
      expect(sent, `${plant.plantId} the other user's id reached Teams`).not.toContain(otherId);

      const viewer = await callBackend(system, await system.tokenFor(viewerId), "GET", "/api/v1/notifications");
      const other = await callBackend(system, await system.tokenFor(otherId), "GET", "/api/v1/notifications");
      const otherCount = await callBackend(system, await system.tokenFor(otherId), "GET", "/api/v1/notifications/unread-count");
      expect(viewer.body.items.filter((item: { notificationId: string }) => item.notificationId === raised.id).length, `${plant.plantId} entry for its permitted viewer`).toBe(1);
      expect(other.body.items, `${plant.plantId} entry for another seeded user`).toEqual([]);
      expect(otherCount.body.unread, `${plant.plantId} count for another seeded user`).toBe(other.body.captureSummary ? 1 : 0);
    }
  });
});
