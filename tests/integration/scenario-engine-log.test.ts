// Integration tests: the run log and what leaves the engine. FR-012, FR-034, SIM-RT-06, SIM-MCK-12,
// PT-02, TM-06, T-INT-LOG, T-SEC-PIPELINE-OUT, T-SEC-RESTRICTED.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runCli } from "../../mocks/scenario-engine/cli";
import { bearer } from "../helpers/mock-control-harness";
import { PACK_ID, PACK_VERSION } from "../helpers/pack-config";
import { TODAY, instantClock, play, startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

function textUnder(folder: string): string {
  return readdirSync(folder).map((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? textUnder(path) : readFileSync(path, "utf8");
  }).join("\n");
}

const LETTER_SCENARIO = `scenario: A restricted letter is played
mode: fast
steps:
  - id: send-letter
    at: Mon 09:00
    event: mail.send
    from: official.001@gov-sim.example
    to: [sim.engager01@evo-sim.example]
    item: PACK-ITEM-019
trace: [FR-010]
`;

describe("F-043 run log", () => {
  it("FR-012 each log entry has the RunLogEntry fields and its request identifier is in the target's request log", async () => {
    const { run, report } = await play(simulation.env, "samples/identity-change");
    const logFile = readFileSync(join(simulation.folder, report.runId, "run-log.jsonl"), "utf8").trim().split("\n");
    expect(logFile).toHaveLength(3);
    const entries = logFile.map((line) => JSON.parse(line));
    for (const entry of entries) {
      expect(Object.keys(entry).sort()).toEqual(expect.arrayContaining(
        ["eventType", "itemIds", "outcome", "personIds", "realTime", "requestIdentifier", "simulatedTime", "stepIndex", "target"],
      ));
    }
    const target = run.mockRuns().get("test-only-target")!;
    const status = await (await fetch(`${simulation.env.mockControlUrl}/v1/mock-runs/${target.runId}/status`, { headers: bearer(target.credential) })).json();
    const logged = status.requestLog.map((entry: { requestIdentifier: string }) => entry.requestIdentifier);
    for (const entry of entries) expect(logged).toContain(entry.requestIdentifier);
    expect(status.requestLog.filter((entry: { origin: string }) => entry.origin === "scenario-engine")).toHaveLength(3);
  });

  it("FR-012 no log line holds an address, a cast name or an item field value", async () => {
    const { report } = await play(simulation.env, "samples/identity-change");
    const text = readFileSync(join(simulation.folder, report.runId, "run-log.jsonl"), "utf8");
    expect(text).not.toMatch(/@|Mara|Alex|Nora|Linton|Rowan|Vale|Procedural simulated|Synthetic working/);
    expect(text).toMatch(/PERSON-003/);
  });

  it("FR-034 a played restricted letter's text is found nowhere under the output folder", async () => {
    const root = mkdtempSync(join(tmpdir(), "f043-letter-"));
    mkdirSync(join(root, "samples"));
    writeFileSync(join(root, "samples", "letter.yaml"), LETTER_SCENARIO);
    const { report } = await play(simulation.env, "samples/letter", { scenarioRoot: root });
    expect(report.events[0].outcome).toBe("played");
    expect(simulation.env.testOnlyTarget.received[0].itemIds).toEqual(["PACK-ITEM-019"]);
    expect(textUnder(simulation.folder)).not.toContain("RESTRICTED-LETTER-001");
    expect(JSON.stringify(report)).not.toContain("RESTRICTED-LETTER-001");
  });

  it("FR-034 console output holds the overall result, the report path and the pack identifiers only", async () => {
    const lines: string[] = [];
    const exit = await runCli(["--scenario", "samples/identity-change", "--timing", "fast", "--profile", "test-only-target"], {
      write: (line) => lines.push(line),
    }, { environment: simulation.env, clock: instantClock(), today: TODAY });
    expect(exit).toBe(0);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(new RegExp(`^result=pass report=\\S+run-report\\.json pack=${PACK_ID}@${PACK_VERSION.replaceAll(".", "\\.")}$`));
    expect(lines.join("\n")).not.toMatch(/@evo-sim|@gov-sim|PERSON-|Procedural simulated|RESTRICTED-LETTER/);
  });

  it("SIM-RT-06 the report holds no item content either", async () => {
    const { report } = await play(simulation.env, "samples/identity-change");
    expect(JSON.stringify(report)).not.toMatch(/Procedural simulated|simulatedFooter|inventedName/);
  });
});
