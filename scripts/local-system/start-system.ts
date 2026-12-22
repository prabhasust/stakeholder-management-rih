// Starts the one system definition (F-013 FR-001, FR-002, FR-006; contracts/local-system.md LS-01 to LS-05).
// `npm run start:local` calls it with the settings ports, the shared test helper with free ports. Nothing else differs.
//
//   LS-01  live mode is refused before any part starts
//   LS-03  one result line per part, then the time and the machine
//   LS-04  on any failure: the part and the reason, every started part stopped in reverse order, no ready line
//   LS-05  ready only when every part's readiness check passed, within 300 seconds
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, platform, release, totalmem } from "node:os";
import { join } from "node:path";
import { selectConnectorMode } from "../../connectors/shared/mode";
import { loadSimulationSettings } from "../../mocks/scenario-engine/environment-guard";
import { loadEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { createLocalCertificate } from "../create-local-certificate";
import type { AssistantHarness } from "../simulated-assistant-services";
import type { ReportsHarness } from "../simulated-reports-services";
import type { DynamicsHarnessOptions, PortalHarnessOptions, PowerAppsHarnessOptions } from "../simulated-power-platform-services";
import type { SaasHarnessOptions } from "../simulated-saas-services";
import {
  settingsPorts, startFolder, systemDefinition, type PortPlan, type StartedPart, type SystemContext, type SystemPart,
  type SystemStep,
} from "./system-definition";

export const LIVE_MODE_REFUSAL = "Live mode is not allowed in a simulation environment. Nothing was started.";
const TIME_LIMIT_SECONDS = 300;
const TIME_LIMIT_REASON = "The start took longer than 5 minutes.";
/**
 * The simulated profile `npm run start:local` uses when no profile is placed. Its hub and pick-up groups are the
 * generated seed's (F-009 PR feedback 1, decision 2): the directory pick-up is all or nothing, so one group the seed
 * does not hold would refuse every request. Tests that need the small test seed's groups pass their own profile.
 */
export const DEFAULT_LOCAL_PROFILE = "tests/fixtures/environment-profiles/simulated-local.json";
// The profile a person places for the pilot (F-004 H2). The file name is an assumption: no approved source names it.
const PLACED_PROFILE = "environments/ust-profile.json";
/** A connector mode setting is an environment variable named like `CON09_MODE` (F-012 settings). */
const CONNECTOR_MODE_SETTING = /^CON\d{2}_MODE$/;

export interface StartOptions {
  /** `settings`: the command's fixed ports. `free`: the computer picks each one (the helper, LS-09). */
  ports: "settings" | "free";
  /** Test harness only: single ports to use instead, to make one part fail on purpose. */
  portOverrides?: Partial<PortPlan>;
  write?: (line: string) => void;
  /** Default: environments/ust-profile.json once a person places it, else `DEFAULT_LOCAL_PROFILE`. */
  profilePath?: string;
  /** Test harness only (F-004): an identity seed other than the generated one. */
  identitySeedPath?: string;
  /** Where the simulation control credential file goes; default the simulation settings' output folder. */
  outputFolder?: string;
  /** Test harness only: extra backend options (T013 `testRoutes`). */
  backendExtras?: Record<string, unknown>;
  /** Test harness only (F-019 T030): the assistant part's fault-test seams. */
  assistantHarness?: AssistantHarness;
  /** Test harness only (F-027 T058): the reports part's fault-test seams. */
  reportsHarness?: ReportsHarness;
  /** Test harness only (F-041 data-model §7.1): a test-only approved list, location and source reader. */
  saas?: SaasHarnessOptions;
  /** Test harness only (F-039): a test-only catalogue view and settings for CON-19, and a listener for its lines. */
  dynamics?: DynamicsHarnessOptions;
  /** Test harness only (F-039): the same for CON-21 and the `portal-submission-read` job. */
  portal?: PortalHarnessOptions;
  /** Test harness only (F-039): a test-only catalogue view for CON-20. */
  powerApps?: PowerAppsHarnessOptions;
  /** Test harness only (F-032 T101): the clock the `notification-send` job raises reminders by. */
  reminderClock?: () => Date;
  env?: Record<string, string | undefined>;
}

/** A started system: what the parts made, and the way to stop them all. */
export interface RunningLocalSystem {
  context: SystemContext;
  parts: StartedPart[];
  readySeconds: number;
  stop(): Promise<void>;
}

export type StartResult =
  | { ok: true; exitCode: 0; system: RunningLocalSystem; elapsedSeconds: number }
  | { ok: false; exitCode: 1; reason: string; failedPart?: string; elapsedSeconds: number };

/** Thrown for a refusal before anything started. */
export class LocalStartRefused extends Error {}

/** A reason fit for one result line: plain words, one line, no quotes, at most 200 characters. */
function plainReason(error: unknown): string {
  const message = error instanceof Error ? error.message : "The part could not start.";
  return message.replace(/["\r\n]+/g, " ").trim().slice(0, 200) || "The part could not start.";
}

/**
 * LS-01: the profile's mode is `simulated` and every connector mode setting resolves to `simulated` through F-002's
 * guard. Read before anything starts, from the raw file, so a profile the loader would refuse is refused here first.
 */
function assertSimulatedOnly(profilePath: string, env: Record<string, string | undefined>): void {
  const mode = (JSON.parse(readFileSync(profilePath, "utf8")) as { mode?: unknown }).mode;
  if (mode !== "simulated") throw new LocalStartRefused(LIVE_MODE_REFUSAL);
  for (const [name, value] of Object.entries(env)) {
    if (!CONNECTOR_MODE_SETTING.test(name) || value === undefined || value === "") continue;
    try {
      // F-002's guard throws for `live` in a simulation environment; anything that is not `simulated` is refused too.
      if (selectConnectorMode("simulation", value as "simulated" | "sandbox" | "live") !== "simulated") throw new Error(value);
    } catch {
      throw new LocalStartRefused(LIVE_MODE_REFUSAL);
    }
  }
}

/**
 * F-004 and LS-08: the options that change what is started (another identity seed, extra backend routes, fixed test
 * ports) are for the test harness only. It is recognised by an environment variable that only files under tests/ set.
 */
function assertHarnessOptionsAllowed(options: StartOptions, env: Record<string, string | undefined>): void {
  if (options.identitySeedPath !== undefined && env.SRIH_TEST_HARNESS !== "1") {
    throw new LocalStartRefused("The --identity-seed option is only for tests. Nothing was started.");
  }
  const hasTestOnlyOption = options.backendExtras !== undefined || options.portOverrides !== undefined || options.assistantHarness !== undefined
    || options.saas !== undefined || options.reportsHarness !== undefined || options.dynamics !== undefined || options.portal !== undefined || options.powerApps !== undefined;
  if (hasTestOnlyOption && env.SRIH_TEST_HARNESS !== "1") {
    throw new LocalStartRefused("Test-only start options are only for tests. Nothing was started.");
  }
}

/**
 * The profile for a start on free ports: the identity addresses moved to the chosen identity port, and F-009's
 * job-control relay pointed at the chosen background service port.
 */
function profileForFreePorts(profilePath: string, ports: Pick<PortPlan, "identity" | "background">): string {
  const profile = JSON.parse(readFileSync(profilePath, "utf8"));
  const base = `https://127.0.0.1:${ports.identity}/runs/default`;
  profile.identity.trustedIssuer = `${base}/evo-sim/v2.0`;
  profile.identity.metadataUrl = `${base}/evo-sim/v2.0/.well-known/openid-configuration`;
  profile.directoryConnector.tokenUrl = `${base}/evo-sim/oauth2/v2.0/token`;
  profile.directoryConnector.graphBaseUrl = `${base}/graph/v1.0`;
  if (profile.jobControl) profile.jobControl.baseUrl = `http://127.0.0.1:${ports.background}`;
  const path = join(startFolder(), "profile.json");
  writeFileSync(path, JSON.stringify(profile));
  return path;
}

/**
 * A port nothing listens on now. The identity mock and the web app need theirs before they start (R-03), and the
 * background service needs its own before the backend's relay is given its address (F-009).
 */
async function freePort(): Promise<number> {
  const net = await import("node:net");
  return new Promise((done) => {
    const probe = net.createServer();
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => done(port));
    });
  });
}

/** The context every part starts from. */
async function createContext(options: StartOptions, env: Record<string, string | undefined>): Promise<SystemContext> {
  const settings = loadSimulationSettings();
  const chosenProfile = options.profilePath ?? (existsSync(PLACED_PROFILE) ? PLACED_PROFILE : DEFAULT_LOCAL_PROFILE);
  let ports = settingsPorts(settings, loadEnvironmentProfile(chosenProfile), env);
  let profilePath = chosenProfile;
  if (options.ports === "free") {
    ports = {
      mockControl: 0, identity: await freePort(), records: 0, documents: 0, assistant: 0, reports: 0, messaging: 0, outlookMail: 0, outlookCalendar: 0,
      onenoteNotes: 0, excelWorkbooks: 0, teams: 0, publicFeeds: 0, consultationPortal: 0, saas: 0, warehouse: 0, database: 0, reportingTool: 0, dynamics: 0, portalSite: 0, appClient: 0, proxy: 0, engine: 0, backend: 0, flows: 0, background: await freePort(), web: await freePort(),
    };
    profilePath = profileForFreePorts(chosenProfile, ports);
  }
  ports = { ...ports, ...options.portOverrides };
  const { certificatePath, keyPath } = createLocalCertificate();
  return {
    ports,
    profilePath,
    profile: loadEnvironmentProfile(profilePath),
    identitySeedPath: options.identitySeedPath,
    tls: { cert: readFileSync(certificatePath), key: readFileSync(keyPath), certificatePath, keyPath },
    settings,
    outputFolder: options.outputFolder ?? settings.outputFolder,
    simulationCredential: `MOCK-TOKEN-${randomUUID()}`,
    webOrigin: `https://127.0.0.1:${ports.web}`,
    backendExtras: options.backendExtras,
    assistantHarness: options.assistantHarness,
    reportsHarness: options.reportsHarness,
    env,
    saasHarness: options.saas,
    dynamicsHarness: options.dynamics,
    portalHarness: options.portal,
    powerAppsHarness: options.powerApps,
    reminderClock: options.reminderClock,
    addresses: {},
  };
}

/**
 * Starts one part and waits for its readiness check. A part that started but failed its check is stopped here,
 * because it never reaches the list of started parts that a failure stops (FR-002, PR feedback 1 B6).
 */
async function startPart(part: SystemPart, context: SystemContext): Promise<StartedPart> {
  const started = await part.start(context);
  if (started.url) context.addresses[part.name] = started.url;
  try {
    await started.ready();
  } catch (error) {
    await started.stop().catch(() => undefined);
    throw error;
  }
  return started;
}

const resultLine = (name: string, url: string | undefined) => `local-start: part=${name}${url ? ` url=${url}` : ""} result=ready`;
const failureLine = (name: string, reason: string) => `local-start: part=${name} result=failure reason="${reason}"`;

const OUT_OF_TIME = "out_of_time";

/** The work's result, or OUT_OF_TIME when the milliseconds run out first. The timer never outlives the race. */
async function withinTime<T>(work: Promise<T>, milliseconds: number): Promise<T | typeof OUT_OF_TIME> {
  let timer: NodeJS.Timeout | undefined;
  const outOfTime = new Promise<typeof OUT_OF_TIME>((done) => { timer = setTimeout(() => done(OUT_OF_TIME), Math.max(0, milliseconds)); });
  try {
    return await Promise.race([work, outOfTime]);
  } finally {
    clearTimeout(timer);
  }
}

/** What starting the steps left: every part that started and passed its check, and the first failure, if any. */
export interface StepsOutcome {
  started: StartedPart[];
  failure?: { reason: string; part?: string };
}

/**
 * Starts the steps in order, the parts of one step together, and stops at the first failure. Each step is raced
 * against the time left (LS-05, PR feedback 1 W12), so a part that hangs fails the start instead of holding it.
 * A part still starting when the time runs out is stopped as soon as it has started, so nothing is left running.
 * The caller stops the parts in `started`.
 */
export async function startSteps(
  steps: SystemStep[], context: SystemContext, write: (line: string) => void, timeLimitMilliseconds: number,
): Promise<StepsOutcome> {
  const deadline = Date.now() + timeLimitMilliseconds;
  const started: StartedPart[] = [];
  for (const step of steps) {
    const parts = "together" in step ? step.together : [step];
    const starting = parts.map((part) => startPart(part, context));
    const outcomes = await withinTime(Promise.allSettled(starting), deadline - Date.now());
    if (outcomes === OUT_OF_TIME) {
      for (const start of starting) void start.then((part) => part.stop()).catch(() => undefined);
      write(`local-start: result=failure reason="${TIME_LIMIT_REASON}"`);
      return { started, failure: { reason: TIME_LIMIT_REASON } };
    }
    // Parts of one step start together; their lines are written afterwards in definition order, so the order is fixed.
    let failure: StepsOutcome["failure"];
    outcomes.forEach((outcome, index) => {
      if (outcome.status === "fulfilled") {
        started.push(outcome.value);
        write(resultLine(parts[index].name, outcome.value.url));
      } else {
        const reason = plainReason(outcome.reason);
        failure ??= { part: parts[index].name, reason };
        write(failureLine(parts[index].name, reason));
      }
    });
    if (failure) return { started, failure };
  }
  return { started };
}

/** Starts every part in order; on the first failing step stops all that started. Never throws after LS-01. */
export async function startLocalSystem(options: StartOptions): Promise<StartResult> {
  const write = options.write ?? ((line: string) => { process.stderr.write(`${line}\n`); });
  const env = options.env ?? process.env;
  const startedAt = Date.now();
  const elapsed = () => (Date.now() - startedAt) / 1000;
  let started: StartedPart[] = [];
  const stopAll = async () => { for (const part of started.splice(0).reverse()) await part.stop().catch(() => undefined); };

  let context: SystemContext;
  try {
    assertSimulatedOnly(options.profilePath ?? (existsSync(PLACED_PROFILE) ? PLACED_PROFILE : DEFAULT_LOCAL_PROFILE), env);
    assertHarnessOptionsAllowed(options, env);
    context = await createContext(options, env);
  } catch (error) {
    const reason = plainReason(error);
    write(`local-start: refused reason="${reason}"`);
    return { ok: false, exitCode: 1, reason, elapsedSeconds: elapsed() };
  }

  const fail = async (reason: string, failedPart?: string): Promise<StartResult> => {
    await stopAll();
    // F-043: the elapsed time is reported on a failure too, never as a ready line.
    write(`local-start: elapsed-seconds=${elapsed().toFixed(1)}`);
    return { ok: false, exitCode: 1, reason, failedPart, elapsedSeconds: elapsed() };
  };

  const outcome = await startSteps(systemDefinition(), context, write, TIME_LIMIT_SECONDS * 1000 - elapsed() * 1000);
  started = outcome.started;
  if (outcome.failure) return fail(outcome.failure.reason, outcome.failure.part);

  const readySeconds = Math.round(elapsed() * 100) / 100;
  // The time is written next to the machine it was measured on, so SC-001 can be read honestly.
  write(`local-start: ready-in-seconds=${readySeconds} os=${platform()} ${release()} cpus=${cpus().length} memory-gb=${Math.round(totalmem() / 1024 ** 3)}`);
  write(`local-start: elapsed-seconds=${elapsed().toFixed(1)}`);
  return { ok: true, exitCode: 0, elapsedSeconds: elapsed(), system: { context, parts: [...started], readySeconds, stop: stopAll } };
}
