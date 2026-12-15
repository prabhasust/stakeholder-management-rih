// F-023 (FR-016, FR-019) beside F-016 FR-035: an interaction that has been removed leaves every list and no longer
// opens, so a risk related to it must not show it, count it, or let anyone relate it again.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { RiskRecordView } from "../../apps/web/src/features/risks/risk-client";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionWrites, storedVersionOf, versionSeenBy } from "../support/interaction-writes";
import { laidRisk, riskDoors, riskLayout } from "../support/risk-doors";
import { addTo, endOn, fieldOf } from "../support/risk-linking";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** A confirmed interaction the S&E lead can open, related to the risk by that lead. */
async function relatedInteraction(riskId: string) {
  const lead = await system.tokenFor(riskLayout().userIds.lead);
  const confirmed = system.records.readRows("srih_interactions").filter((row) => row.srih_status === "confirmed" && row.statecode !== 1);
  for (const row of confirmed) {
    const id = String(row.srih_interactionid);
    if ((await interactionWrites.get(system, lead, id)).status !== 200) continue;
    const added = await addTo(system, "lead", riskId, "/related", { table: "interaction", record: id });
    expect(added.status, added.text).toBe(201);
    return (added.body as unknown as RiskRecordView).related.find((each) => each.id === id)!;
  }
  throw new Error("The S&E lead can open no confirmed interaction.");
}

describe("a removed interaction and the risks related to it", () => {
  it("fr_016 it leaves the risk page and its count, and cannot be related or unrelated", async () => {
    const lead = await system.tokenFor(riskLayout().userIds.lead);
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const relation = await relatedInteraction(risk.id);

    const removed = await interactionWrites.remove(system, lead, relation.id, { removal: "soft-deleted" }, {
      version: await versionSeenBy(system, riskLayout().userIds.lead, relation.id),
    });
    expect(removed.status, removed.text).toBe(200);

    const page = await riskDoors.get(system, lead, risk.id);
    const view = page.body as unknown as RiskRecordView;
    expect(view.related.filter((each) => each.id === relation.id)).toEqual([]);
    expect(view.counts.interactions).toBe(view.related.filter((each) => each.table === "interaction").length);
    expect(page.text).not.toContain(relation.title);

    const again = await addTo(system, "lead", laidRisk("RSK-READY").id, "/related", { table: "interaction", record: relation.id });
    expect(fieldOf(again), again.text).toEqual([400, "record"]);
    const ended = await endOn(system, "lead", risk.id, `/related/${relation.relationId}`, relation.version);
    expect(ended.status, ended.text).toBe(404);

    // The relation was only out of sight: restoring the interaction brings it back.
    const restored = await interactionWrites.restore(system, lead, relation.id, { version: storedVersionOf(system, relation.id) });
    expect(restored.status, restored.text).toBe(200);
    const after = (await riskDoors.get(system, lead, risk.id)).body as unknown as RiskRecordView;
    expect(after.related.map((each) => each.relationId)).toContain(relation.relationId);
  });
});
