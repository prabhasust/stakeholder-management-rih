// Isolated in-memory mock run lifecycle for FR-008 and D-02.
import { randomUUID } from "node:crypto";
import type { FaultMode } from "./fault-modes";
import { isFaultMode } from "./fault-modes";
import { findFixedPersona, findSeededUser, issueMockCredential, type MockCredential } from "./persona";
import { isMockCredentialAccepted } from "./persona";
import { createMockRunStatus, type MockRunState, type MockRunStatus } from "./status";
import { loadMockSeed, type MockSeed } from "./seed-loader";
import { MockRequestLog, type MockRequestLogEntry, type RequestOrigin } from "./request-log";
import { SimulatedClock, type ClockSetResult } from "./simulated-clock";
import { EngineIntakeRegistry, sharedIntakeRegistry } from "./engine-intake-registry";
import type { EngineEventReceipt } from "./engine-event";

export type { MockRunState } from "./status";

export interface MockRun {
  runId: string;
  personaId: string;
  seedName: string;
  faultMode: FaultMode;
  state: MockRunState;
  credential: MockCredential;
  seed: MockSeed;
  /** The time the seed's day offsets are re-based to (SYN-TIM-01). */
  simulationNow: Date;
  /** Credentials issued for other seeded users on this run, by credential value. */
  userCredentials: Map<string, MockCredential>;
  /** State a backend mock keeps for this run, built from the seed; reset builds it again. */
  backendState?: unknown;
  /** Simulated time of this run only (F-043 FR-005); a reset clears it. */
  clock: SimulatedClock;
  /** Engine-played items, shown by pack identifier only (F-043 FR-016); a reset empties it. */
  engineReceipts: EngineEventReceipt[];
  /** The time source for everything this run's mocks stamp or expire (SIM-RT-08, F-008). */
  time: RunClock;
}

/** What a run needs from a clock. The security-domain `Clock` port fits it, so a test can pass a fake one. */
export interface RunClock {
  now(): Date;
}

const systemClock: RunClock = { now: () => new Date() };

/** The backends with no seed (Synthetic Data Specification §8.3): the monitoring and privileged access mocks. */
export const SEEDLESS_BACKENDS = ["sys-011", "sys-012"] as const;
export type SeedlessBackend = typeof SEEDLESS_BACKENDS[number];

/** The seed name of a seedless run starts with this, as in `seedless-sys-012`. */
const SEEDLESS_SEED_PREFIX = "seedless-";

export function isSeedlessBackend(value: string): value is SeedlessBackend {
  return (SEEDLESS_BACKENDS as readonly string[]).includes(value);
}

/** Builds a backend mock's per-run state from the seed. */
export type BackendStateFactory = (seed: MockSeed, simulationNow: Date) => unknown;

/**
 * The system a mock run stands for: `sys-002` is SYS-002, the test-only target is its own system. A seedless run
 * (`seedless-sys-012`) stands for the same system as a seeded one would, so the engine's events reach its intake.
 */
export function systemIdForSeed(seedName: string): string {
  const match = /^(?:seedless-)?sys-(\d{3})$/.exec(seedName);
  if (match) return `SYS-${match[1]}`;
  return seedName === "sim-test-only-target" ? "test-only-target" : seedName;
}

/** The fixed run every mock that asks for one starts with (FR-022). */
export const DEFAULT_RUN_ID = "default";

export interface MockRunManagerOptions {
  /** When set, a run named `default` exists as soon as the manager is made. */
  defaultRun?: { personaId: string; seedName: string };
  /** Where engine events are handed on; defaults to the process-wide registry. */
  intakeRegistry?: EngineIntakeRegistry;
  /** F-008: the time every run stamps and expires with; the real clock when not given. */
  time?: RunClock;
}

export type ResetListener = (runId: string) => void;

/** Holds all mock state only in memory and isolates runs. */
export class MockRunManager {
  private readonly runs = new Map<string, MockRun>();
  private readonly requestLog = new MockRequestLog();
  private readonly stateFactories = new Map<string, BackendStateFactory>();
  private readonly resetListeners: ResetListener[] = [];

  public readonly intakeRegistry: EngineIntakeRegistry;
  private readonly time: RunClock;

  /** The second argument is either the intake registry (F-043 callers) or an options object (F-004 callers). */
  public constructor(private readonly maxRuns = 100, registryOrOptions: EngineIntakeRegistry | MockRunManagerOptions = {}) {
    const options: MockRunManagerOptions = registryOrOptions instanceof EngineIntakeRegistry ? {} : registryOrOptions;
    this.time = options.time ?? systemClock;
    this.intakeRegistry =
      registryOrOptions instanceof EngineIntakeRegistry ? registryOrOptions : (options.intakeRegistry ?? sharedIntakeRegistry);
    if (options.defaultRun) {
      this.createRun(DEFAULT_RUN_ID, options.defaultRun.personaId, options.defaultRun.seedName);
    }
  }

  /** Lets a mock rebuild its own state (keys, sessions) when a run goes back to its seed (SIM-MCK-06). */
  public onReset(listener: ResetListener): void {
    this.resetListeners.push(listener);
  }

  /** A backend mock registers how its per-run state is made from a seed. */
  public registerStateFactory(seedName: string, factory: BackendStateFactory): void {
    this.stateFactories.set(seedName, factory);
  }

  /** Returns the backend state of one run, or nothing when no factory is registered. */
  public getBackendState<T>(runId: string): T | undefined {
    return this.runs.get(runId)?.backendState as T | undefined;
  }

  /** Issues a credential for one seeded user on an existing run. */
  public issueCredential(runId: string, personaId: string): MockCredential | undefined {
    const run = this.runs.get(runId);
    if (!run || !findSeededUser(personaId)) return undefined;
    const credential = issueMockCredential(personaId, runId);
    run.userCredentials.set(credential.credential, credential);
    return credential;
  }

  /**
   * Issues a credential for a fixed persona on an existing run, such as the records mock's backend service
   * persona (F-006). The persona must be one of the fixed set; a seeded user goes through issueCredential.
   */
  public issueFixedPersonaCredential(runId: string, personaId: string): MockCredential | undefined {
    const run = this.runs.get(runId);
    if (!run || !findFixedPersona(personaId)) return undefined;
    const credential = issueMockCredential(personaId, runId, run.time.now().getTime());
    run.userCredentials.set(credential.credential, credential);
    return credential;
  }

  /** Finds the run and the seeded user a credential was issued for. */
  public findRunByCredential(credential: string): { run: MockRun; personaId: string } | undefined {
    for (const run of this.runs.values()) {
      const issued = run.userCredentials.get(credential);
      if (issued && isMockCredentialAccepted(credential, issued.personaId, run.runId, issued)) {
        return { run, personaId: issued.personaId };
      }
    }
    return undefined;
  }

  /** Returns one in-memory run for payload-free control operations. */
  public getRun(runId: string): MockRun | undefined {
    return this.runs.get(runId);
  }

  /** Checks that a credential belongs to this run and persona. */
  public isCredentialAccepted(runId: string, credential: string | undefined): boolean {
    const run = this.runs.get(runId);
    if (!run) return false;
    return isMockCredentialAccepted(
      credential,
      run.personaId,
      run.runId,
      run.credential,
      run.time.now().getTime(),
    );
  }

  public runCount(): number {
    return this.runs.size;
  }

  /** The ids of every live run, oldest first. */
  public runIds(): string[] {
    return [...this.runs.keys()];
  }

  /** True for a MOCK-TOKEN- credential issued to any live run; tells a wrong-run credential (403) from an unknown one (401). */
  public isCredentialIssued(credential: string): boolean {
    return [...this.runs.values()].some((run) => run.credential.credential === credential);
  }

  /** `simulationNow` is the time the seed's day offsets are re-based to (F-005, SYN-TIM-01). */
  public create(personaId: string, seedName: string, simulationNow: Date = new Date()): MockRun {
    return this.createRun(randomUUID().replaceAll("-", ""), personaId, seedName, simulationNow);
  }

  private createRun(runId: string, personaId: string, seedName: string, simulationNow: Date = new Date()): MockRun {
    // A run is for a fixed persona or, on the records mock, a seeded hub user (F-005).
    if (!findFixedPersona(personaId) && !findSeededUser(personaId)) {
      throw new Error("Unknown synthetic persona");
    }
    if (!seedName || seedName.length > 128) {
      throw new Error("Invalid synthetic seed name");
    }
    const seed = loadMockSeed(seedName);
    if (!seed.records) throw new Error("Synthetic seed records are invalid");
    return this.addRun(runId, personaId, seedName, seed, simulationNow);
  }

  /** A run for a backend that has no seed: it starts empty and fills only from what the hub sends it (FR-034). */
  public createSeedless(personaId: string, backend: SeedlessBackend): MockRun {
    if (!findFixedPersona(personaId)) {
      throw new Error("Unknown synthetic persona");
    }
    if (!isSeedlessBackend(backend)) throw new Error("This backend has a seed; use create");
    const seedName = `${SEEDLESS_SEED_PREFIX}${backend}`;
    return this.addRun(randomUUID().replaceAll("-", ""), personaId, seedName, { seedName, records: [] }, this.time.now());
  }

  private addRun(runId: string, personaId: string, seedName: string, seed: MockSeed, simulationNow: Date): MockRun {
    if (this.runs.size >= this.maxRuns) {
      // The default run is never the one dropped to make room.
      const oldestRunId = [...this.runs.keys()].find((id) => id !== DEFAULT_RUN_ID);
      // Only the default run is left: refuse rather than go over the limit.
      if (!oldestRunId) throw new Error(`The run limit of ${this.maxRuns} is reached and only the default run is held.`);
      this.end(oldestRunId);
    }
    const run: MockRun = {
      runId,
      personaId,
      seedName,
      faultMode: "none",
      state: "ready",
      credential: issueMockCredential(personaId, runId, this.time.now().getTime()),
      seed,
      time: this.time,
      simulationNow,
      userCredentials: new Map(),
      clock: new SimulatedClock(),
      engineReceipts: [],
    };
    run.backendState = this.stateFactories.get(seedName)?.(seed, simulationNow);
    this.runs.set(runId, run);
    return run;
  }

  public reset(runId: string, personaId: string): boolean {
    const run = this.runs.get(runId);
    if (!run || run.personaId !== personaId) return false;
    if (run.state !== "ready" && run.state !== "fault-active" && run.state !== "reset") return false;
    run.faultMode = "none";
    run.state = "ready";
    run.clock.clear();
    run.engineReceipts = [];
    this.intakeRegistry.clearRun(runId);
    // A seedless run has no seed file: it returns to the empty start it was made with (FR-034). F-009's local security
    // jobs keep one open for each seedless backend, so a reset of every run reaches them.
    run.seed = run.seedName.startsWith(SEEDLESS_SEED_PREFIX) ? { seedName: run.seedName, records: [] } : loadMockSeed(run.seedName);
    // A backend mock's state is built again from the reloaded seed (F-005).
    run.backendState = this.stateFactories.get(run.seedName)?.(run.seed, run.simulationNow);
    this.requestLog.destroy(runId);
    for (const listener of this.resetListeners) listener(runId);
    return true;
  }

  /** Sets this run's simulated clock; undefined when the run does not exist. */
  public setClock(runId: string, simulatedTime: string, rate: number): ClockSetResult | undefined {
    return this.runs.get(runId)?.clock.set(simulatedTime, rate);
  }

  public recordEngineReceipt(runId: string, receipt: EngineEventReceipt): void {
    this.runs.get(runId)?.engineReceipts.push(receipt);
  }

  public listEngineReceipts(runId: string): EngineEventReceipt[] {
    return [...(this.runs.get(runId)?.engineReceipts ?? [])];
  }

  public setFault(runId: string, personaId: string, faultMode?: FaultMode): boolean;
  public setFault(runId: string, faultMode: FaultMode): boolean;
  public setFault(runId: string, personaOrFault: string, faultMode?: FaultMode): boolean {
    const run = this.runs.get(runId);
    if (!run) return false;
    const personaId = faultMode ? personaOrFault : run.personaId;
    const nextFaultMode = faultMode ?? (personaOrFault as FaultMode);
    if (run.personaId !== personaId || !isFaultMode(nextFaultMode)) return false;
    run.faultMode = nextFaultMode;
    run.state = nextFaultMode === "none" ? "ready" : "fault-active";
    return true;
  }

  public status(runId: string): MockRunStatus | undefined {
    const run = this.runs.get(runId);
    if (!run) return undefined;
    return createMockRunStatus({
      runId: run.runId,
      state: run.state,
      faultMode: run.faultMode,
      simulatedClock: run.clock.read(),
      requestLog: this.requestLog.read(runId),
    });
  }

  /** Records received request metadata without payload values or credentials. */
  public recordRequest(
    runId: string,
    entry: Omit<MockRequestLogEntry, "runId" | "origin"> & { origin?: RequestOrigin },
  ): void {
    if (!this.runs.has(runId)) return;
    this.requestLog.record({ ...entry, origin: entry.origin ?? "control", runId });
  }

  public end(runId: string): boolean {
    const run = this.runs.get(runId);
    if (!run) return false;
    run.state = "ended";
    this.intakeRegistry.clearRun(runId);
    this.requestLog.destroy(runId);
    this.runs.delete(runId);
    return true;
  }
}

/** Creates an isolated run with fixed synthetic persona and seed inputs. */
export function createMockRun(
  personaId: string,
  seedName: string,
): MockRun {
  return new MockRunManager().create(personaId, seedName);
}
