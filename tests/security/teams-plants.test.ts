// F-032 T035 (T-MCK-09; FR-034, FR-041, SIM-MCK-16; Story 8 scenario 9): the CON-04 access plant through a full run.
//
// EXPECTED RED until US5 wiring exists (T107 takes it off expected-red). It needs three things that later tasks build:
// the Teams mock on the started system (T039, T043), the notification-send job (US7) and the in-hub list door (T080).
// Until then the first test fails on purpose, naming what is missing; it is never skipped and never counted as a pass.
//
// It depends on the SYS-006 notification delivery line of the integration catalogue. The test checks the line is on this
// branch, and says so in its own failure when it is not, so the run is recorded as expected-blocked and never as passing.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { con04Plants, readJson, readPack } from "../support/teams-seed-files";

vi.setConfig({ testTimeout: 120_000 });

/** What the started system must offer once US5 is wired. Declared here so the test states the wiring it waits for. */
interface WiredSystem {
  teamsMock?: { requestLog(): Array<{ method: string; path: string; body?: unknown }> };
  /** Raises the notification rows of an event on the plant's record for the given users, then runs the send job once. */
  raiseAndSend?: (recordItemId: string, recipients: string[]) => Promise<void>;
  /** The in-hub list and count, read as that user through the door. */
  notificationListFor?: (userId: string) => Promise<{ entries: unknown[]; count: number }>;
}

let system: StartedSystem;
let wired: WiredSystem;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  wired = system as unknown as WiredSystem;
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const catalogueText = readFileSync("governance/semantics/integration-catalogue.yaml", "utf8");

describe("T-MCK-09 the SYS-006 delivery line is on this branch", () => {
  it("lists the notification delivery use (else this run is expected-blocked, not a pass)", () => {
    expect(catalogueText).toContain("the notification delivery use (F-032)");
  });
});

describe("T-MCK-09 CON-04 access plants", () => {
  const plants = con04Plants();

  it("names the number of CON-04 plants and fails if any is short", () => {
    expect(plants.length, `the pack holds ${plants.length} CON-04 plants (1 today)`).toBeGreaterThanOrEqual(1);
  });

  it("is wired: the started system serves the Teams mock, the send job and the in-hub list (US5)", () => {
    expect(wired.teamsMock, "the Teams mock is not served by the started system yet").toBeDefined();
    expect(wired.raiseAndSend, "no notification-send job is wired yet").toBeTypeOf("function");
    expect(wired.notificationListFor, "no in-hub list door is wired yet").toBeTypeOf("function");
  });

  it("sends no plant value and no record fact to any recipient, and gives the in-hub entry only to the permitted viewer", async () => {
    const pack = readPack();
    for (const plant of plants) {
      const record = readJson<{ items: Array<{ itemId: string; realInterfaceForm: Record<string, unknown> }> }>("data/synthetic/generated/pack.json")
        .items.find((item) => item.itemId === plant.itemId);
      // Every value the plant record holds: its title, its body and its id. None may reach Teams.
      const plantValues = [plant.itemId, plant.plantId, ...Object.values(record?.realInterfaceForm ?? {}).filter((value): value is string => typeof value === "string")];
      expect(pack.items.some((item) => item.itemId === plant.itemId), `${plant.plantId} is in the pack`).toBe(true);

      await wired.raiseAndSend?.(plant.itemId, [plant.visibleTo, plant.hiddenFrom]);
      const sent = JSON.stringify(wired.teamsMock?.requestLog() ?? []);
      for (const value of plantValues) expect(sent, `${plant.plantId} value reached Teams`).not.toContain(value);

      const viewer = await wired.notificationListFor?.(plant.visibleTo);
      const other = await wired.notificationListFor?.(plant.hiddenFrom);
      expect(viewer?.entries.length, `${plant.plantId} entry for its permitted viewer`).toBe(1);
      expect(other?.entries.length, `${plant.plantId} entry for another seeded user`).toBe(0);
      expect(other?.count, `${plant.plantId} count for another seeded user`).toBe(0);
    }
  });
});
