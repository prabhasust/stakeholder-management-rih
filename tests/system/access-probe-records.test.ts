// T017 (TS-07; FR-005, SC-002, RDC-11; PR feedback 1 B8, W13): `npm run probe` against the started system reports a
// result for each of F-013's three read doors (list, one record, search) and every other record door registered under
// `records-interface`. The command targets the started system through the plan the shared helper writes (the backend's
// address, the certificate and each seeded user's token and targets); each attempt asks the started backend for a
// record that user may not open, and a reply that carries the record is a leak and fails the run. When the command
// cannot run the record doors it says `recordDoors=not-tested` and exits non-zero, never a plain pass. Early warning,
// never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
// The probe asks every registered door as every seeded user, which is more requests than the default per-user limit lets
// through a minute (F-033 added seven doors, F-035 five); a raised test-only limit keeps each attempt a real refusal, not a throttle wait.
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

async function probe(argv: string[]): Promise<{ code: number; line: string }> {
  const lines: string[] = [];
  const code = await runProbeCli(["--profile", "test-only-target", ...argv], { write: (line) => lines.push(line) }, {
    environment: system.simulation.environment,
  });
  return { code, line: lines.join("\n") };
}

describe("TS-07 the access probe reaches every registered record door of the started system", () => {
  it("fr_005 with the helper's plan, reports a result for list, one record and search, each attempt refused, and exits 0", async () => {
    const plan = await system.writeRecordDoorPlan();
    // The plan holds bearer tokens, so only its owner may read it (as the control credential file, TM-03).
    expect(statSync(plan).mode & 0o777).toBe(0o600);
    // F-019 (FR-034): the assistant door is part of a passing run too; without its plan the run is incomplete.
    const { code, line } = await probe(["--record-doors", plan, "--assistant-door", await system.writeAssistantDoorPlan()]);
    expect(line).toMatch(/^result=pass /);
    expect(line).toMatch(/ recordDoors=pass /);
    const path = /recordReport=(\S+)/.exec(line)?.[1];
    if (!path) throw new Error(`The probe printed no record-door report: ${line}`);
    const report = JSON.parse(readFileSync(path, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    expect(report.result).toBe("pass");
    expect(new Set(report.attempts.map((attempt) => attempt.door))).toEqual(new Set(RECORD_DOORS));
    expect(RECORD_DOORS).toEqual(expect.arrayContaining(["record-list", "record-one", "record-search"]));
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    // W13: a run whose every part passed exits 0, nothing else.
    expect(code).toBe(0);
    // The printed line and the report carry no token.
    expect(line).not.toMatch(/eyJ|MOCK-TOKEN/);
    expect(readFileSync(path, "utf8")).not.toMatch(/eyJ|MOCK-TOKEN/);
    // The run grows with every registered door (F-016 and F-023 both added some; F-026 added three, and the
    // run then took 623 s alone on 10 Dec). The probe paces itself under the backend rate limit, so the time
    // allowed grows with the doors; the check itself is unchanged.
  }, 900_000);

  it("fr_005 without a plan, says recordDoors=not-tested and exits non-zero, never a plain pass", async () => {
    const { code, line } = await probe([]);
    expect(line).toMatch(/ recordDoors=not-tested /);
    expect(line).not.toMatch(/^result=pass /);
    expect(code).not.toBe(0);
  }, 240_000);

  it("fr_005 with a plan whose backend does not answer, says recordDoors=not-tested and exits non-zero", async () => {
    const plan = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as Record<string, unknown>;
    const unreachable = join(mkdtempSync(join(tmpdir(), "f013-probe-")), "plan.json");
    writeFileSync(unreachable, JSON.stringify({ ...plan, backendUrl: "https://127.0.0.1:9" }), { mode: 0o600 });
    const { code, line } = await probe(["--record-doors", unreachable]);
    expect(line).toMatch(/ recordDoors=not-tested /);
    expect(code).not.toBe(0);
  }, 240_000);

  it("fr_005 a plan that cannot be read is refused the same way", async () => {
    const { code, line } = await probe(["--record-doors", join(tmpdir(), "no-such-plan.json")]);
    expect(line).toMatch(/ recordDoors=not-tested /);
    expect(code).not.toBe(0);
  }, 240_000);
});
