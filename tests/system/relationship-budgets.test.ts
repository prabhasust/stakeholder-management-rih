// F-025 T090 (TS-33; NFR-001, NFR-PERF-02, SC-007): store calls per door, counted in the records mock's request log by request id, are
// within the upper bounds of nfr-verification-plan.md "Store-call budgets per door". Home's row is counted once, through
// `listNeedsAttention` (Home adds no call of its own: tests/e2e/relationship-needs-attention.spec.ts). The counting can fail: a
// budget of one fewer than a door makes is shown to be over.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { RELATIONSHIP_BASE } from "../support/relationship-doors";
import { entriesOf, holders, stakeholderOf, startRelationshipSystem } from "../support/relationship-key";

let system: StartedSystem;
beforeAll(async () => { system = await startRelationshipSystem(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** One call to the backend as a holder, and how many store requests carried its request id. */
async function storeCallsOf(base: string, path: string): Promise<{ status: number; calls: number }> {
  const token = await system.tokenFor(holders()[0]);
  const requestId = randomUUID();
  const reply = await callBackend(system, token, "GET", `${base}${path}`, { requestId });
  return { status: reply.status, calls: system.records.requestLog().filter((entry) => entry.requestIdentifier === requestId).length };
}

const person = () => stakeholderOf("ASM-COOLING");

describe("TS-33 store calls per door stay within the budget (NFR-001)", () => {
  const cases: Array<[string, string, string, number]> = [
    ["getStakeholderAssessments", RELATIONSHIP_BASE, "", 6],
    ["listPriority", RELATIONSHIP_BASE, "/priority?pageSize=100", 42],
    ["getPriorityMap", RELATIONSHIP_BASE, "/priority/map", 41],
    ["getHeatMap", RELATIONSHIP_BASE, "/heat-map", 30],
    ["listNeedsAttention (the Home row's one call)", RELATIONSHIP_BASE, "/needs-attention?pageSize=5", 62],
    ["listNeedsAttention (the full list)", RELATIONSHIP_BASE, "/needs-attention?pageSize=100", 62],
    ["getRelationshipSettings", RELATIONSHIP_BASE, "/settings", 3],
  ];
  for (const [name, base, path, budget] of cases) {
    it(`nfr_001 ${name} makes at most ${budget} store calls`, async () => {
      const where = name === "getStakeholderAssessments" ? `/${person().kind}/${person().id}/assessments` : path;
      const { status, calls } = await storeCallsOf(base, where);
      expect(status).toBe(200);
      expect(calls, `${name} made ${calls}`).toBeLessThanOrEqual(budget);
      expect(calls, "the count sees the store calls").toBeGreaterThan(0);
    }, 60_000);
  }

  it("nfr_001 the count can fail: the heat map makes more than one store call, so a budget of one is over", async () => {
    const { calls } = await storeCallsOf(RELATIONSHIP_BASE, "/heat-map");
    expect(calls).toBeGreaterThan(1);
  });

  it("nfr_001 the register list for a holder adds at most 3 calls to a caller's without the profile", async () => {
    const holder = await storeCallsOf("/api/v1/register", "/stakeholders?pageSize=25");
    const token = await system.tokenFor(entriesOf("ASM-VOLUME").find((entry) => !(entry.expected as { assessmentAccess: boolean }).assessmentAccess)!.seededUser);
    const requestId = randomUUID();
    await callBackend(system, token, "GET", "/api/v1/register/stakeholders?pageSize=25", { requestId });
    const without = system.records.requestLog().filter((entry) => entry.requestIdentifier === requestId).length;
    expect(holder.calls - without, `holder ${holder.calls}, without ${without}`).toBeLessThanOrEqual(3);
  });
});
