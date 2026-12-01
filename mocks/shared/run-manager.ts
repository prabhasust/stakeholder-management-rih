// Isolated in-memory mock run lifecycle for FR-008 and D-02.
import { randomUUID } from "node:crypto";
import type { FaultMode } from "./fault-modes";
import { isFaultMode } from "./fault-modes";
import { findFixedPersona, issueMockCredential, type MockCredential } from "./persona";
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
}

/** The fixed run every mock that asks for one starts with (FR-022). */
export const DEFAULT_RUN_ID = "default";

export interface MockRunManagerOptions {
  /** When set, a run named `default` exists as soon as the manager is made. */
  defaultRun?: { personaId: string; seedName: string };
}

export type ResetListener = (runId: string) => void;

/** Holds all mock state only in memory and isolates runs. */
export class MockRunManager {
  private readonly runs = new Map<string, MockRun>();
  private readonly requestLog = new MockRequestLog();
  private readonly resetListeners: ResetListener[] = [];

  public constructor(private readonly maxRuns = 100, options: MockRunManagerOptions = {}) {
    if (options.defaultRun) {
      this.createRun(DEFAULT_RUN_ID, options.defaultRun.personaId, options.defaultRun.seedName);
    }
  }

  /** Lets a mock rebuild its own state (keys, sessions) when a run goes back to its seed (SIM-MCK-06). */
  public onReset(listener: ResetListener): void {
    this.resetListeners.push(listener);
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

  public create(personaId: string, seedName: string): MockRun {
    return this.createRun(randomUUID().replaceAll("-", ""), personaId, seedName);
  }

  private createRun(runId: string, personaId: string, seedName: string): MockRun {
    if (!findFixedPersona(personaId)) {
      throw new Error("Unknown synthetic persona");
    }
    if (!seedName || seedName.length > 128) {
      throw new Error("Invalid synthetic seed name");
    }
    const seed = loadMockSeed(seedName);
    if (!seed.records) throw new Error("Synthetic seed records are invalid");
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
      credential: issueMockCredential(personaId, runId),
      seed,
    };
    this.runs.set(runId, run);
    return run;
  }

  public reset(runId: string, personaId: string): boolean {
    const run = this.runs.get(runId);
    if (!run || run.personaId !== personaId) return false;
    if (run.state !== "ready" && run.state !== "fault-active" && run.state !== "reset") return false;
    run.faultMode = "none";
    run.state = "ready";
    run.seed = loadMockSeed(run.seedName);
    for (const listener of this.resetListeners) listener(runId);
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
