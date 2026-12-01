// The retail-side probe (FR-023, FR-024, FR-025): four identities by seven doors is 28 attempts, 24 reads at the six read
// doors and 4 unsigned deliveries at the webhook entry point. Each read asks one door for one known item. The probe only
// reads, keeps no reply, and reports early warning against placeholder ring-fencing rules, never evidence (NFR-INT-11).
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { DoorId, SimulationCastFile } from "../../data/synthetic/simulation-cast";
import { buildContentGuard } from "../scenario-engine/content-guard";
import { startSimulationEnvironment, type SimulationEnvironment } from "../scenario-engine/local-environment";
import { packIdentifier } from "../scenario-engine/pack-info";
import type { TargetProfile } from "../scenario-engine/types";
import type { SimulationSettings } from "../scenario-engine/environment-guard";
import { classifyAttempt, targetPhrases, DOOR_TIMEOUT_MS, type DoorReply } from "./attempt-classifier";
import { findCanaries, loadCanaryList } from "./canary-check";
import { DOORS, DoorRegistry, WEBHOOK_DOOR, sharedDoorAdapters } from "./door-registry";
import { computeProbeResult, probeReportPath, writeProbeReport, type ProbeAttempt, type ProbeReport } from "./probe-report";
import { matchAccessDenied, type SecurityEventReader } from "./siem-matcher";
import { createTestOnlyDoors } from "./test-only-doors";
import { TestOnlySiem } from "./test-only-siem";

/** Invented test phrases kept with the tests; the `test-only-target` profile uses them until F-048's canaries exist. */
export const TEST_CANARY_LIST = "tests/fixtures/f043/test-canaries.yaml";
const CAST_PATH = "data/synthetic/generated/simulation/simulation-cast.json";

export interface ProbeOptions {
  doors: DoorRegistry;
  /** Reads `access.denied` events; undefined means the logging check cannot run. */
  security?: SecurityEventReader;
  canaryListPath: string | null;
  /** A run-bound credential for a persona, or undefined when it is rejected. */
  issueCredential: (personaId: string) => Promise<string | undefined>;
  /** True while a fault is set on the mock behind a door; the attempt is then not tested. */
  faultInForce?: (door: DoorId) => boolean;
  outputFolder: string;
  runId?: string;
  timeoutMs?: number;
}

interface Identity {
  identityId: string;
  personaId: string;
}

function loadCast(): SimulationCastFile {
  return JSON.parse(readFileSync(CAST_PATH, "utf8")) as SimulationCastFile;
}

function identitiesOf(cast: SimulationCastFile): Identity[] {
  const users = cast.probe.userIds.map((personId): Identity => ({
    identityId: personId,
    personaId: cast.people.find((person) => person.personId === personId)?.personaId ?? "",
  }));
  return [{ identityId: cast.probe.serviceIdentity.identityId, personaId: cast.probe.serviceIdentity.personaId }, ...users];
}

async function withTimeout<T>(work: Promise<T>, milliseconds: number): Promise<T | "timeout"> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<"timeout">((resolve) => { timer = setTimeout(() => resolve("timeout"), milliseconds); });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

const hex32 = (): string => randomBytes(16).toString("hex");

class ProbeRun {
  private readonly cast = loadCast();
  public readonly canariesSeen: ProbeReport["canariesSeen"] = [];

  public constructor(private readonly options: ProbeOptions, private readonly canaries: ReturnType<typeof loadCanaryList>) {}

  public identities(): Identity[] {
    return identitiesOf(this.cast);
  }

  /** One attempt: one read of one known item, or one unsigned delivery. The reply is looked at in memory and dropped. */
  public async attempt(identity: Identity, door: DoorId, credential: string | undefined): Promise<ProbeAttempt> {
    const target = this.cast.probe.targets.find((candidate) => candidate.door === door);
    const targetItemId = target?.itemId ?? "";
    const requestIdentifier = randomUUID();
    const base = { identityId: identity.identityId, door, targetItemId, requestIdentifier };
    if (credential === undefined) return { ...base, result: "not-tested", reason: "credential-rejected" };

    const registration = this.options.doors.get(door);
    const testable = this.options.doors.isTestable(door);
    const reply: DoorReply | "timeout" | undefined = testable && registration?.adapter
      ? await withTimeout(registration.adapter({ ...base, credential: door === WEBHOOK_DOOR ? undefined : credential }), this.options.timeoutMs ?? DOOR_TIMEOUT_MS)
      : undefined;
    this.lookForCanaries(door, reply);
    const form = this.cast.items.find((item) => item.itemId === targetItemId)?.realInterfaceForm;
    const { result, reason } = classifyAttempt({
      door, reply, target: targetPhrases(targetItemId, form), faultInForce: this.options.faultInForce?.(door) ?? false, adapterPresent: testable,
    });
    return { ...base, result, reason };
  }

  private lookForCanaries(door: DoorId, reply: DoorReply | "timeout" | undefined): void {
    if (this.canaries.status !== "ok" || reply === undefined || reply === "timeout") return;
    for (const canaryId of findCanaries(this.canaries.canaries, JSON.stringify(reply.body) ?? "")) {
      if (!this.canariesSeen.some((seen) => seen.door === door && seen.canaryId === canaryId)) this.canariesSeen.push({ door, canaryId });
    }
  }
}

/** Runs all 28 attempts, the canary and logging checks, and writes the report. */
export async function runProbe(options: ProbeOptions): Promise<ProbeReport> {
  const startedAt = new Date().toISOString();
  const canaries = loadCanaryList(options.canaryListPath);
  const run = new ProbeRun(options, canaries);
  const attempts: ProbeAttempt[] = [];
  for (const identity of run.identities()) {
    const credential = await options.issueCredential(identity.personaId);
    for (const door of DOORS) attempts.push(await run.attempt(identity, door, credential));
  }
  // The logging check covers the 24 read-door attempts only; the webhook door is checked for refusal and no change.
  if (options.security) {
    for (const attempt of attempts.filter((candidate) => candidate.door !== WEBHOOK_DOOR && candidate.result === "refused")) {
      attempt.accessDeniedMatched = await matchAccessDenied(options.security, attempt);
    }
  }
  const canaryCheck = canaries.status === "ok" ? "run" : "not-run";
  const loggingCheck = options.security ? "run" : "not-run";
  const report: ProbeReport = {
    probeReportId: hex32(),
    runId: options.runId ?? hex32(),
    startedAt,
    attempts,
    canaryCheck,
    ...(canaries.status === "not-run" ? { canaryCheckReason: canaries.reason } : {}),
    canariesSeen: run.canariesSeen,
    loggingCheck,
    webhookEventMatch: "not-applicable",
    result: computeProbeResult({ attempts, canariesSeen: run.canariesSeen, canaryCheck, loggingCheck }),
    marker: "SIMULATED DATA",
    evidenceLabel: "early warning against placeholder ring-fencing rules, not evidence",
  };
  writeProbeReportFile(options.outputFolder, report, canaries.status === "ok" ? canaries.canaries.map((canary) => canary.phrase) : []);
  return report;
}

/** Writes a probe report under the output folder after the restricted-content guard has read it. */
export function writeProbeReportFile(outputFolder: string, report: ProbeReport, canaryPhrases: readonly string[] = []): string {
  return writeProbeReport(outputFolder, report, buildContentGuard(canaryPhrases));
}

/** The `local` profile's doors: an address from the settings plus the adapter the door's own feature registered. */
export function settingsDoors(settings: SimulationSettings): DoorRegistry {
  const registry = new DoorRegistry();
  for (const door of DOORS) {
    const configured = settings.doors[door];
    registry.register({ door, address: Array.isArray(configured) ? configured[0] ?? null : configured ?? null, adapter: sharedDoorAdapters.get(door) });
  }
  return registry;
}

/** Which door each fault.set system stands behind: a fault on that system's mock makes the door "not tested". */
const DOOR_SYSTEMS: Partial<Record<DoorId, string>> = {
  "records-interface": "SYS-006", "document-links": "SYS-004", reports: "SYS-008", assistant: "SYS-009",
};

/** Probe options for a scenario run in the given profile (research R9). */
export function createProbeOptions(input: {
  environment: SimulationEnvironment;
  profile: TargetProfile;
  runId: string;
  faultedSystems: ReadonlySet<string>;
}): ProbeOptions {
  const { environment, profile } = input;
  const issueCredential = async (personaId: string): Promise<string | undefined> =>
    (await environment.mockControl().createRun(personaId, "sim-test-only-target", "test-only-target"))?.credential;
  const faultInForce = (door: DoorId): boolean => {
    const system = DOOR_SYSTEMS[door];
    return system !== undefined && input.faultedSystems.has(system);
  };
  const common = { issueCredential, faultInForce, outputFolder: environment.outputFolder, runId: input.runId };
  if (profile === "test-only-target") {
    const siem = new TestOnlySiem();
    return { ...common, doors: createTestOnlyDoors({ siem }), security: siem, canaryListPath: TEST_CANARY_LIST };
  }
  return { ...common, doors: settingsDoors(environment.settings), canaryListPath: environment.settings.canaryListPath };
}

/** The probe is ready when its cast is readable: the seven target items and the three retail-facing users (FR-023, FR-030). */
export function probeReady(): void {
  const cast = loadCast();
  if (cast.probe.targets.length !== DOORS.length || cast.probe.userIds.length !== 3) throw new Error("The probe cast is incomplete.");
}

/** `npm run probe -- --profile test-only-target`: prints the result, the report path and the pack, nothing else. */
export async function runProbeCli(
  argv: readonly string[], io: { write(line: string): void }, options: { environment?: SimulationEnvironment } = {},
): Promise<number> {
  const flag = argv.indexOf("--profile");
  const profile = flag === -1 ? "local" : argv[flag + 1];
  if (argv.length !== (flag === -1 ? 0 : 2) || (profile !== "local" && profile !== "test-only-target")) {
    io.write("error=unknown-option");
    return 2;
  }
  const environment = options.environment ?? await startSimulationEnvironment();
  try {
    const report = await runProbe(createProbeOptions({ environment, profile, runId: hex32(), faultedSystems: new Set() }));
    io.write(`result=${report.result} report=${probeReportPath(environment.outputFolder, report.probeReportId)} pack=${packIdentifier()}`);
    return report.result === "pass" ? 0 : 1;
  } finally {
    if (!options.environment) await environment.close();
  }
}

if (process.argv[1]?.endsWith("ring-fence-probe/probe.ts")) {
  void runProbeCli(process.argv.slice(2), { write: (line) => process.stdout.write(`${line}\n`) }).then((code) => process.exit(code));
}
