// Isolated in-memory mock run lifecycle for FR-008 and D-02.
import { randomUUID } from "node:crypto";
import type { FaultMode } from "./fault-modes";
import { isFaultMode } from "./fault-modes";
import { findFixedPersona, findSeededUser, issueMockCredential, type MockCredential } from "./persona";
import { isMockCredentialAccepted } from "./persona";
import { createMockRunStatus, type MockRunStatus } from "./status";
import { loadMockSeed, type MockSeed } from "./seed-loader";
import { MockRequestLog, type MockRequestLogEntry } from "./request-log";

export type MockRunState = "created" | "ready" | "fault-active" | "reset" | "failed" | "ended";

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
}

/** Builds a backend mock's per-run state from the seed. */
export type BackendStateFactory = (seed: MockSeed, simulationNow: Date) => unknown;

/** Holds all mock state only in memory and isolates runs. */
export class MockRunManager {
  private readonly runs = new Map<string, MockRun>();
  private readonly requestLog = new MockRequestLog();
  private readonly stateFactories = new Map<string, BackendStateFactory>();

  public constructor(private readonly maxRuns = 100) {}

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
    );
  }

  public create(personaId: string, seedName: string, simulationNow: Date = new Date()): MockRun {
    if (!findFixedPersona(personaId) && !findSeededUser(personaId)) {
      throw new Error("Unknown synthetic persona");
    }
    if (!seedName || seedName.length > 128) {
      throw new Error("Invalid synthetic seed name");
    }
    const seed = loadMockSeed(seedName);
    if (!seed.records) throw new Error("Synthetic seed records are invalid");
    if (this.runs.size >= this.maxRuns) {
      const oldestRunId = this.runs.keys().next().value as string | undefined;
      if (oldestRunId) this.end(oldestRunId);
    }
    const runId = randomUUID().replaceAll("-", "");
    const run: MockRun = {
      runId,
      personaId,
      seedName,
      faultMode: "none",
      state: "ready",
      credential: issueMockCredential(personaId, runId),
      seed,
      simulationNow,
      userCredentials: new Map(),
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
    run.backendState = this.stateFactories.get(run.seedName)?.(run.seed, run.simulationNow);
    this.requestLog.destroy(runId);
    return true;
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
      requestLog: this.requestLog.read(runId),
    });
  }

  /** Records received request metadata without payload values or credentials. */
  public recordRequest(
    runId: string,
    entry: Omit<MockRequestLogEntry, "runId">,
  ): void {
    if (!this.runs.has(runId)) return;
    this.requestLog.record({ ...entry, runId });
  }

  public end(runId: string): boolean {
    const run = this.runs.get(runId);
    if (!run) return false;
    run.state = "ended";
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
