// F-016 T036 and T039 (TS-32; NFR-PERF-10): the store calls one request makes, counted in the records mock's request log
// by the request id, for a person's timeline page, an organisation's, one interaction and one create. The budgets are
// nfr-verification-plan.md's: person 8, organisation 14, getInteraction 7, a write 6. The counts are written to
// test-results/interaction-store-calls.json so the figures can be recorded as measured, never guessed.
// F-006's access-log writes are bookkeeping that follows the reads and are not counted (as in the organisation test).
import { mkdirSync, writeFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, keyTimelines } from "../support/interaction-doors";
import { creators, interactionWrites, newInteractionBody } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

const BUDGET = { person: 8, organisation: 14, getInteraction: 7, write: 6 };
const measured: Record<string, { calls: number; byKind: Record<string, number> }> = {};

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/interaction-store-calls.json", `${JSON.stringify({ budget: BUDGET, measured }, null, 2)}\n`);
  await system?.stop();
}, 60_000);

function countFor(label: string, requestId: string): number {
  const byKind: Record<string, number> = {};
  for (const entry of system.records.requestLog()) {
    // A change set is one call (the plan counts "one change set"); the mock also logs each write inside it as `:write:`.
    if (entry.requestIdentifier !== requestId || entry.fieldNames.includes("srih_requestid") || entry.outcome.includes(":write:")) continue;
    // The fields asked for say which table was read, so a count over budget names the reads that made it.
    const kind = `${entry.outcome} ${entry.fieldNames.slice(0, 6).join(",")}`;
    byKind[kind] = (byKind[kind] ?? 0) + 1;
  }
  const calls = Object.values(byKind).reduce((sum, count) => sum + count, 0);
  measured[label] = { calls, byKind };
  return calls;
}

const timelineOf = (recordType: "person" | "organisation") =>
  keyTimelines().filter((timeline) => timeline.recordType === recordType && timeline.expect === "ok").sort((a, b) => b.entries.length - a.entries.length)[0];

describe("TS-32 store calls per door (NFR-PERF-10)", () => {
  for (const recordType of ["person", "organisation"] as const) {
    it(`nfr_perf_10 one page of a ${recordType}'s timeline stays within ${BUDGET[recordType]} store calls`, async () => {
      const timeline = timelineOf(recordType);
      const reply = await interactionDoors.getTimeline(system, await system.tokenFor(timeline.seededUser), { recordType, recordId: timeline.recordId, pageSize: 25 });
      expect(reply.status, reply.text).toBe(200);
      expect(countFor(`${recordType}Timeline`, reply.requestId)).toBeLessThanOrEqual(BUDGET[recordType]);
    }, 60_000);
  }

  it("nfr_perf_10 one interaction's page and one create stay within their budgets", async () => {
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user));
    expect(created.status, created.text).toBe(201);
    expect(countFor("createInteraction", created.requestId)).toBeLessThanOrEqual(BUDGET.write);
    const page = await interactionWrites.get(system, token, String(created.body.id));
    expect(page.status, page.text).toBe(200);
    expect(countFor("getInteraction", page.requestId)).toBeLessThanOrEqual(BUDGET.getInteraction);
  }, 60_000);
});
