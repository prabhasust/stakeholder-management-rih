// T012 (T-SPEED-01; NFR-001, NFR-PERF-06 [Proposed, not binding], SC-010): each briefing subject's generate, once, at normal mock speed,
// is at or under 120 seconds. The times are printed so the notes can record them.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { counted } from "../support/briefing-pack";
import { generate, readableRecordEntries, tokenOf } from "../support/briefing-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const BUDGET_MILLISECONDS = 120_000;
let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-SPEED-01 a pack in 120 seconds", () => {
  it("each record subject, once, as the user who may read it, is made within the budget", async () => {
    const seen = new Set<string>();
    const times: string[] = [];
    for (const entry of readableRecordEntries().filter((candidate) => candidate.filterCase === "default")) {
      if (seen.has(entry.subjectKey)) continue;
      seen.add(entry.subjectKey);
      const started = performance.now();
      const reply = await generate(system, await tokenOf(system, entry.userKey), entry);
      const taken = performance.now() - started;
      expect(reply.status, entry.subjectKey).toBe(200);
      expect(taken, `${entry.subjectKey} took ${Math.round(taken)} ms`).toBeLessThanOrEqual(BUDGET_MILLISECONDS);
      times.push(`${entry.subjectKey}=${Math.round(taken)}ms`);
    }
    // Six record subjects are in the shared pack. The seventh, the very long subject, is timed by the volume run (briefing-volume.test.ts),
    // which adds its rows (DEC-F030-COORD-SWEEP).
    expect(counted("subjects timed", seen.size)).toBeGreaterThanOrEqual(6);
    console.info(`T-SPEED-01 ${times.join(" ")}`);
  }, 900_000);
});
