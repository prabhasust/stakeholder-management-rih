// F-023 T101 (FR-031, FR-019; SC-011; Story 2 scenario 6; TS-39): what Home's "Open risks" card is given, through the
// started system, compared with the risk answer key for every seeded user. A risk the user may not open changes
// nothing on their card.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { RiskMatrixView, RiskSettingsView } from "../../apps/web/src/features/risks/risk-client";
import { loadOpenRisks } from "../../apps/web/src/features/risks/risk-home-card";
import { isDrawableRiskGrid, type HomeRiskGrid } from "../../apps/web/src/shared/records/home-card-registry";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { entriesFor, riskDoors, riskKey, riskLayout } from "../support/risk-doors";
import { newRiskBody } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

class Refused extends Error {}

function bodyOfRead<Body>(reply: DoorReply): Body {
  if (reply.status === 403) throw new Refused();
  expect(reply.status, reply.text).toBe(200);
  return reply.body as unknown as Body;
}

/** The card's own loader, over the doors as this user. A refusal is thrown, as the web client throws it. */
async function cardOf(hubUserId: string): Promise<HomeRiskGrid | "refused"> {
  const token = await system.tokenFor(hubUserId);
  try {
    return await loadOpenRisks({
      getRiskMatrix: async (filters) => bodyOfRead<RiskMatrixView>(await riskDoors.matrix(system, token, { ...filters })),
      getRiskSettings: async () => bodyOfRead<RiskSettingsView>(await riskDoors.settings(system, token)),
    });
  } catch (error) {
    if (error instanceof Refused) return "refused";
    throw error;
  }
}

const TONES: Record<string, string> = { green: "good", amber: "cooling", red: "risk" };

describe("T101 the Home card against the answer key (FR-031, SC-011)", () => {
  it("sc_011 for every seeded user, all 25 cells have the key's count and colour, and no grid for one with none", async () => {
    const cells = riskKey().matrixConfigurations.find((each) => each.configurationId === "synthetic")!.cells;
    let drawn = 0;
    let empty = 0;
    for (const entry of entriesFor("RSK-HOME")) {
      const expected = entry.matrix[0].counts;
      const card = await cardOf(entry.seededUser);
      const shown = card !== "refused" && isDrawableRiskGrid(card);
      expect(shown, entry.seededUser).toBe(expected.some((count) => count > 0));
      if (card === "refused" || !shown) { empty += 1; continue; }
      drawn += 1;
      expect(card.cells).toHaveLength(25);
      cells.forEach((cell, index) => {
        const found = card.cells.find((each) => each.likelihood === cell.likelihood && each.consequence === cell.consequence)!;
        expect([found.count, found.tone], `${entry.seededUser} ${cell.likelihood}x${cell.consequence}`)
          .toEqual([expected[index], cell.colourLevel === null ? "card" : TONES[cell.colourLevel]]);
        expect(found.bandWord).not.toBe("");
      });
    }
    // Both outcomes are really tried.
    expect([drawn > 0, empty > 0]).toEqual([true, true]);
  }, 120_000);

  it("fr_019 a new risk the user may not open changes no count on their card", async () => {
    const { lead, retailEngager } = riskLayout().userIds;
    const before = { lead: await cardOf(lead), retail: await cardOf(retailEngager) };
    const made = await riskDoors.change(system, await system.tokenFor(lead), "POST", "", newRiskBody({ scope: "network", likelihood: 5, consequence: 5 }));
    expect(made.status, made.text).toBe(201);
    expect(await cardOf(retailEngager)).toEqual(before.retail);
    expect(await cardOf(lead)).not.toEqual(before.lead);
  });
});
