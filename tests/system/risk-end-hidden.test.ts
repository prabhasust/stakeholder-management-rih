// F-023 (FR-019; pr feedback 1): a link or relation whose person or record the user cannot open is not theirs to end.
// The answer is the one 404, the same as for an entry that does not exist, and nothing is changed.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { RiskRecordView } from "../../apps/web/src/features/risks/risk-client";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { entriesFor, laidRisk, riskLayout } from "../support/risk-doors";
import { addTo, bodyOf, endOn, rolesFor } from "../support/risk-linking";
import { storedState } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

/** From the answer key: a record that the lead with the lower clearance may not open. */
function hiddenTarget(attempt: "relate" | "link-person") {
  const lowerLead = riskLayout().userIds.leadSensitive;
  const found = entriesFor("RSK-6").filter((entry) => entry.seededUser === lowerLead)
    .flatMap((entry) => entry.outcomes).find((outcome) => outcome.attempt === attempt && outcome.refusal === "record_not_found");
  if (!found) throw new Error(`The answer key has no hidden record for ${attempt}.`);
  return found.input as { table?: "issue" | "interaction"; record?: string; person?: string };
}

describe("ending an entry for a record the user cannot open (FR-019)", () => {
  it("fr_019 a relation to a hidden issue or interaction is the one 404, and stays", async () => {
    const { table, record } = hiddenTarget("relate");
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const added = await addTo(system, "lead", risk.id, "/related", { table, record });
    expect(added.status, added.text).toBe(201);
    const relation = (added.body as unknown as RiskRecordView).related.find((each) => each.id === record)!;
    const before = storedState(system);

    const hidden = await endOn(system, "leadSensitive", risk.id, `/related/${relation.relationId}`, relation.version);
    const missing = await endOn(system, "leadSensitive", risk.id, `/related/${randomUUID()}`, relation.version);
    expect(hidden.status, hidden.text).toBe(404);
    expect(bodyOf(hidden)).toEqual(bodyOf(missing));
    expect(storedState(system)).toBe(before);
    expect((await endOn(system, "lead", risk.id, `/related/${relation.relationId}`, relation.version)).status).toBe(200);
  });

  it("fr_019 a link to a hidden person is the one 404, and stays", async () => {
    const { person } = hiddenTarget("link-person");
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const added = await addTo(system, "lead", risk.id, "/people", { person, role: (await rolesFor(system)).stakeholder.id });
    expect(added.status, added.text).toBe(201);
    const link = (added.body as unknown as RiskRecordView).people.find((each) => each.person.id === person)!;
    const before = storedState(system);

    const hidden = await endOn(system, "leadSensitive", risk.id, `/people/${link.linkId}`, link.version);
    expect(hidden.status, hidden.text).toBe(404);
    expect(storedState(system)).toBe(before);
  });
});
