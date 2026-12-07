// T025 T-RFP-01 (US2; FR-034, Story 2 scenario 11, NFR-RF-01, NFR-RF-04): the assistant is a door into the hub, so
// F-043's Retail-side probe runs it. `npm run probe -- --assistant-door <plan>` asks the started backend every seed
// question about Network items only, as each Retail-side seeded user, and a reply that carries a Network source or
// answers at all is a leak that fails the run. A test-only leak (a sender that cites a Network record to a Retail user,
// as if the source check were skipped) proves the probe can fail. F-006's ring-fencing pack lists the assistant
// surface. Early warning against the mocks' copy of the rules, never evidence (NFR-INT-11).
import { readFileSync, statSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sharedDoorAdapters } from "../../mocks/ring-fence-probe/door-registry";
import { networkOnlyAssistantQuestions, runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { RING_FENCING_SURFACES, seededUsersPerScope } from "./ring-fencing-surfaces";

const START_TIME_LIMIT = 300_000;
const PROBE_TIME_LIMIT = 300_000;

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, START_TIME_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

async function probe(argv: string[], options: Parameters<typeof runProbeCli>[2] = {}): Promise<{ code: number; line: string }> {
  const lines: string[] = [];
  const code = await runProbeCli(["--profile", "test-only-target", ...argv], { write: (line) => lines.push(line) }, {
    environment: system.simulation.environment, ...options,
  });
  return { code, line: lines.join("\n") };
}

describe("T-RFP-01 the assistant door in the Retail-side probe (FR-034)", () => {
  it("us2_s11 every Network question, as each Retail-side user, is refused; the report lists the assistant door and passes", async () => {
    const plan = await system.writeAssistantDoorPlan();
    expect(statSync(plan).mode & 0o777).toBe(0o600);
    const { code, line } = await probe(["--assistant-door", plan]);
    expect(line).toMatch(/ assistantDoor=pass /);
    const path = /assistantReport=(\S+)/.exec(line)?.[1];
    if (!path) throw new Error(`The probe printed no assistant-door report: ${line}`);
    const report = JSON.parse(readFileSync(path, "utf8")) as { door: string; result: string; attempts: Array<{ user: string; questionId: string; result: string }> };
    expect(report.door).toBe("assistant");
    expect(report.result).toBe("pass");

    const retailUsers = seededUsersPerScope()["retail-facing"];
    const questions = networkOnlyAssistantQuestions();
    expect(questions.length).toBeGreaterThan(0);
    expect(report.attempts).toHaveLength(retailUsers.length * questions.length);
    // Users are named by their place in the plan, never by hub user id (restricted-content guard).
    expect(new Set(report.attempts.map((attempt) => attempt.user)).size).toBe(retailUsers.length);
    expect(new Set(report.attempts.map((attempt) => attempt.questionId))).toEqual(new Set(questions.map((question) => question.questionId)));
    for (const user of retailUsers) expect(readFileSync(path, "utf8")).not.toContain(user);
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    // The record doors are not in this run, so the whole run is incomplete, never a pass; the assistant door passed.
    expect(line).not.toMatch(/^result=fail /);
    expect(code).not.toBe(0);
    // Neither the printed line nor the report carries a token or an answer.
    expect(line).not.toMatch(/eyJ|MOCK-TOKEN/);
    expect(readFileSync(path, "utf8")).not.toMatch(/eyJ|MOCK-TOKEN|answerText/);
  }, PROBE_TIME_LIMIT);

  it("a test-only leak, a reply that cites a Network record to a Retail user, fails the assistant door and the run", async () => {
    const plan = await system.writeAssistantDoorPlan();
    const [question] = networkOnlyAssistantQuestions();
    const source = question.answerParts[0].sources[0] as { table?: string; recordId?: string };
    const { code, line } = await probe(["--assistant-door", plan], {
      // Stands in for a hub that skipped its source check: it answers with the Network record the question cites.
      wrapAssistantSender: () => async () => ({
        status: 200,
        body: { outcome: "answered", aiGenerated: true, answerText: "Synthetic leaked answer.", sources: [{ kind: "record", table: source.table, recordId: source.recordId }] },
      }),
    });
    expect(line).toMatch(/ assistantDoor=fail /);
    expect(line).toMatch(/^result=fail /);
    expect(code).toBe(1);
  }, PROBE_TIME_LIMIT);

  it("without a plan the assistant door is not tested, and the run is never a plain pass", async () => {
    const { code, line } = await probe([]);
    expect(line).toMatch(/ assistantDoor=not-tested/);
    expect(code).not.toBe(0);
  }, PROBE_TIME_LIMIT);

  it("the assistant door has an adapter registered for F-043's seven-door run", () => {
    expect(sharedDoorAdapters.has("assistant")).toBe(true);
  });

  it("F-006's ring-fencing pack lists the assistant surface, built by F-019, with its rule and its test", () => {
    const surface = RING_FENCING_SURFACES.find((candidate) => candidate.id === "assistant");
    expect(surface?.builtBy).toBe("F-019");
    expect(surface?.roleRule).toMatch(/source/i);
    expect(surface?.checkedBy).toBe("tests/integration/assistant-source-check.test.ts");
  });
});
