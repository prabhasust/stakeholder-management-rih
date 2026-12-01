// `npm run scenario`, `scenario:samples` and `scenario:reference-week` (FR-004, FR-017, FR-018, FR-034).
// Exit 0 only when every scenario played is a pass. Console output is the overall result, the report path and the
// pack identifier, and nothing else: no address, name or item content (CHK033).
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { EnvironmentGuardError, assertSimulated } from "./environment-guard";
import { startSimulationEnvironment, type SimulationEnvironment } from "./local-environment";
import { packIdentifier } from "./pack-info";
import { playScenarioById, ScenarioRun, type PlayOptions } from "./run-controller";
import { SCENARIO_ROOT, ScenarioIdError, ScenarioNotFoundError } from "./scenario-file";
import { resolveStepTime } from "./scenario-time";
import type { TimingClock } from "./timing";
import { ScenarioRefusal, type TargetProfile, type TimingMode } from "./types";

export interface CliIo {
  write(line: string): void;
  /** Called before each step in step timing mode; the real command waits for Enter. */
  waitForTrigger?(): Promise<void>;
}

/** What a test injects: the environment to play into, a clock that does not wait, and T. */
export interface CliOptions {
  environment?: SimulationEnvironment;
  clock?: TimingClock;
  today?: Date;
}

const VALUE_FLAGS = ["--scenario", "--timing", "--profile", "--environment", "--scenario-root", "--simulated-today"];
const SWITCHES = ["--samples", "--reference-week"];
const TIMING_MODES = ["live", "fast", "step"];
const PROFILES = ["local", "test-only-target"];
const REFERENCE_WEEK = "performance/reference-week";

interface Parsed {
  values: Map<string, string>;
  switches: Set<string>;
}

function parseArguments(argv: readonly string[]): Parsed | undefined {
  const values = new Map<string, string>();
  const switches = new Set<string>();
  for (let position = 0; position < argv.length; position += 1) {
    const flag = argv[position];
    if (SWITCHES.includes(flag)) switches.add(flag);
    else if (VALUE_FLAGS.includes(flag) && argv[position + 1] !== undefined) values.set(flag, argv[++position]);
    else return undefined;
  }
  return { values, switches };
}

function scenarioIds(parsed: Parsed): string[] {
  if (parsed.switches.has("--samples")) {
    const root = parsed.values.get("--scenario-root") ?? SCENARIO_ROOT;
    return readdirSync(join(root, "samples")).filter((name) => name.endsWith(".yaml")).sort().map((name) => `samples/${name.replace(".yaml", "")}`);
  }
  if (parsed.switches.has("--reference-week")) return [REFERENCE_WEEK];
  const single = parsed.values.get("--scenario");
  return single === undefined ? [] : [single];
}

/** Plays one scenario and prints its one line; returns whether it passed. */
async function playOne(
  environment: SimulationEnvironment, scenarioId: string, playOptions: PlayOptions, io: CliIo, label: boolean,
): Promise<boolean> {
  const prefix = label ? `scenario=${scenarioId} ` : "";
  try {
    const { run } = await playScenarioById(environment, scenarioId, playOptions);
    while (run.status().state === "waiting-for-trigger") {
      await io.waitForTrigger?.();
      await run.trigger();
    }
    await run.whenFinished();
    return finish(run, prefix, io);
  } catch (failure) {
    if (failure instanceof ScenarioRefusal) {
      io.write(`${prefix}refused rule=${failure.rule} step=${failure.stepIndex ?? "-"} field=${failure.field ?? "-"}`);
    } else if (failure instanceof ScenarioIdError || failure instanceof ScenarioNotFoundError) {
      io.write(`${prefix}error=scenario-not-found`);
    } else {
      io.write(`${prefix}error=run-failed`);
    }
    return false;
  }
}

function finish(run: ScenarioRun, prefix: string, io: CliIo): boolean {
  const report = run.report();
  const path = run.writeReport();
  io.write(`${prefix}result=${report.result} report=${path} pack=${packIdentifier()}`);
  return report.result === "pass";
}

/**
 * T, the simulation's "today". The reference week is one working week, so today is its Monday morning and no step is
 * before T. The samples play with today at the end of the week, so every step is before T and plays at once: a pipeline
 * gate cannot wait minutes for each sample (PD-02: a step before T plays at once in fast timing mode).
 */
function simulatedToday(parsed: Parsed, referenceWeek: boolean): Date | undefined {
  const chosen = parsed.values.get("--simulated-today");
  if (chosen !== undefined) return resolveStepTime(chosen, new Date()).instant;
  if (referenceWeek) return resolveStepTime("Mon 09:00", new Date()).instant;
  return parsed.switches.has("--samples") ? resolveStepTime("Sun 23:59", new Date()).instant : undefined;
}

export async function runCli(argv: readonly string[], io: CliIo, options: CliOptions = {}): Promise<number> {
  const parsed = parseArguments(argv);
  const timing = parsed?.values.get("--timing");
  const profile = parsed?.values.get("--profile");
  if (!parsed || (timing !== undefined && !TIMING_MODES.includes(timing)) || (profile !== undefined && !PROFILES.includes(profile))) {
    io.write("error=unknown-option");
    return 2;
  }
  try {
    assertSimulated(parsed.values.get("--environment") ?? "simulated", timing);
  } catch (failure) {
    if (!(failure instanceof EnvironmentGuardError)) throw failure;
    io.write(`${failure.code}: ${failure.message}`);
    return 1;
  }
  const ids = scenarioIds(parsed);
  if (ids.length === 0) {
    io.write("error=missing-scenario");
    return 2;
  }
  const referenceWeek = parsed.switches.has("--reference-week");
  const environment = options.environment ?? await startSimulationEnvironment();
  const started = Date.now();
  try {
    const playOptions: PlayOptions = {
      timingMode: referenceWeek ? "fast" : timing as TimingMode | undefined,
      targetProfile: (profile as TargetProfile | undefined) ?? (referenceWeek ? "test-only-target" : "local"),
      scenarioRoot: parsed.values.get("--scenario-root"),
      clock: options.clock,
      today: options.today ?? simulatedToday(parsed, referenceWeek),
    };
    let allPassed = true;
    for (const id of ids) {
      const passed = await playOne(environment, id, playOptions, io, parsed.switches.has("--samples"));
      allPassed = allPassed && passed;
    }
    if (referenceWeek) io.write(`elapsed-minutes=${((Date.now() - started) / 60000).toFixed(1)}`);
    return allPassed ? 0 : 1;
  } finally {
    if (!options.environment) await environment.close();
  }
}

async function waitForEnter(): Promise<void> {
  const prompt = createInterface({ input: process.stdin, output: process.stderr });
  await new Promise<void>((resolve) => prompt.question("Press Enter to play the next step: ", () => { prompt.close(); resolve(); }));
}

if (process.argv[1]?.endsWith("scenario-engine/cli.ts")) {
  void runCli(process.argv.slice(2), { write: (line) => process.stdout.write(`${line}\n`), waitForTrigger: waitForEnter })
    .then((code) => process.exit(code));
}
