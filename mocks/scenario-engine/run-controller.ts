// The run lifecycle (FR-004, FR-007, FR-008, FR-015): plays the steps of one validated scenario into the mocks, keeps
// the run log, checks the expectations and builds the report. One mock run per system (and per acting user) per
// scenario run, so two scenario runs never share a clock, a fault or an item (FR-015).
import { randomUUID } from "node:crypto";
import type { EngineEvent } from "../shared/engine-event";
import { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID } from "../shared/persona";
import { buildContentGuard, type ContentGuard } from "./content-guard";
import { assertSimulated } from "./environment-guard";
import { resolveAction, targetFor } from "./event-catalogue";
import { buildEngineEvent, deliverEvent, type Delivery } from "./event-player";
import { checkExpectations, type CheckContext, type StepFacts } from "./expectation-checkers";
import type { SimulationEnvironment } from "./local-environment";
import { MockControlClient, type ClockReply, type MockRunHandle } from "./mock-control-client";
import { packVersion } from "./pack-info";
import { RunLogWriter } from "./run-log";
import { computeRunResult, writeRunReport } from "./run-report";
import { readScenarioFile } from "./scenario-file";
import { resolveStepTime } from "./scenario-time";
import { loadScenarioContext, validateScenario, type ScenarioContext } from "./scenario-validator";
import { routeFor, seedForSystem, type Route } from "./target-map";
import { chooseTimingMode, clockRate, orderSteps, planOffsets, realClock, runOnSchedule, type TimingClock } from "./timing";
import { playHubAction } from "./user-actions";
import { createProbeOptions, runProbe } from "../ring-fence-probe/probe";
import type {
  ProbeResult, RunLogEntry, RunReport, RunState, RunStatus, Scenario, ScenarioStep, TargetProfile, TimingMode,
} from "./types";

/** The persona the engine acts as; a `user.action` acts as the named user's own persona instead (TM-05). */
const ENGINE_PERSONA = "MOCK-TEST-PERSONA";
const DEFAULT_REPLY_TIMEOUT_MS = 15_000;
const TERMINAL: readonly RunState[] = ["finished", "abandoned", "stopped"];

/**
 * F-037 (CR-F037-06, ADR-F037-05): the reading identity of the two public-source connectors, by the system whose mock
 * run it is given a credential on. The connector can then read what a step played into that run.
 */
const CONNECTOR_PERSONAS: Record<string, string> = {
  "SYS-013": FEEDS_SERVICE_PERSONA_ID,
  "SYS-023": PORTAL_SERVICE_PERSONA_ID,
};

/** A credential for a connector's own identity on one engine mock run. It works on that run only. */
export interface ConnectorGrant {
  systemId: string;
  runId: string;
  credential: string;
}

/** The run's state does not allow what was asked (HTTP 409). */
export class RunConflictError extends Error {}

export interface PlayOptions {
  timingMode?: TimingMode;
  targetProfile?: TargetProfile;
  /** T, the simulation's "today": which week the weekday names in the file fall in. Defaults to now. */
  today?: Date;
  clock?: TimingClock;
  scenarioRoot?: string;
  context?: ScenarioContext;
  /** How long to wait for a target to answer before the step is a target-error. */
  replyTimeoutMs?: number;
}

interface PreparedStep {
  step: ScenarioStep;
  /** 1-based position in the file. */
  index: number;
  simulatedMs: number;
  simulatedTime: string;
}

interface StepResult extends Delivery {
  requestIdentifier: string;
  target: string;
  personIds: string[];
  itemIds: string[];
}


export class ScenarioRun {
  public readonly runId = randomUUID().replaceAll("-", "");
  public readonly timingMode: TimingMode;
  public readonly targetProfile: TargetProfile;
  private state: RunState = "ready";
  /** Next step to play, counted in time order. */
  private position = 0;
  private readonly ordered: PreparedStep[];
  private readonly entries: Array<RunLogEntry | undefined>;
  private readonly handles = new Map<string, MockRunHandle>();
  /** Never written to the run log, the report or any reply of the engine (ADR-F037-05); only `connectorAccess()` hands them out. */
  private readonly connectorGrants: ConnectorGrant[] = [];
  private readonly requestIdentifiers: Record<string, string> = {};
  private readonly faultedSystems = new Map<string, MockRunHandle>();
  private readonly abort = new AbortController();
  private readonly client: MockControlClient;
  private readonly writer: RunLogWriter;
  private readonly startedAt = new Date().toISOString();
  private readonly clock: TimingClock;
  private readonly today: Date;
  private readonly replyTimeoutMs: number;
  private finishedAt: string | undefined;
  private probe: { result: ProbeResult; probeReportId: string } | undefined;
  /** True once this run has told the proxy about a fault, so the end of the run and a reset release it. */
  private proxyTouched = false;
  private readonly directCallReplies = new Map<string, { status: number; retryAfter: boolean }>();
  private inFlight: Promise<void> = Promise.resolve();
  private finalization: Promise<void> | undefined;
  private resolveDone: () => void = () => undefined;
  private readonly done = new Promise<void>((resolve) => { this.resolveDone = resolve; });

  private constructor(
    private readonly environment: SimulationEnvironment,
    public readonly scenarioId: string,
    private readonly scenario: Scenario,
    private readonly context: ScenarioContext,
    private readonly guard: ContentGuard,
    options: PlayOptions,
  ) {
    this.clock = options.clock ?? realClock();
    this.today = options.today ?? new Date(this.clock.now());
    this.timingMode = chooseTimingMode(scenario.mode, options.timingMode);
    this.targetProfile = options.targetProfile ?? "local";
    this.replyTimeoutMs = options.replyTimeoutMs ?? DEFAULT_REPLY_TIMEOUT_MS;
    this.client = new MockControlClient(environment.mockControlUrl);
    this.writer = new RunLogWriter(environment.outputFolder, this.runId, guard);
    // The file is copied here, once: an edit while the run is playing changes the next run, not this one.
    const prepared = scenario.steps.map((step, position): PreparedStep => {
      const time = resolveStepTime(step.at, this.today);
      return { step, index: position + 1, simulatedMs: time.instant.getTime(), simulatedTime: time.iso };
    });
    this.ordered = orderSteps(prepared);
    this.entries = new Array<RunLogEntry | undefined>(scenario.steps.length).fill(undefined);
  }

  /** Validates the environment mode and builds a run in state `ready`; nothing has played yet. */
  public static create(
    environment: SimulationEnvironment, scenarioId: string, scenario: Scenario, options: PlayOptions & { environmentMode?: string } = {},
  ): ScenarioRun {
    assertSimulated(options.environmentMode ?? "simulated", options.timingMode);
    const context = options.context ?? loadScenarioContext();
    return new ScenarioRun(environment, scenarioId, scenario, context, buildContentGuard(), options);
  }

  public async start(): Promise<void> {
    if (this.state !== "ready") throw new RunConflictError(`The run is in state ${this.state} and cannot be started.`);
    if (this.timingMode === "step") {
      this.state = "waiting-for-trigger";
      return;
    }
    this.state = "playing";
    void this.playAll();
  }

  /** Step timing mode: plays exactly one step. */
  public async trigger(): Promise<void> {
    if (this.timingMode !== "step") throw new RunConflictError("A trigger is only accepted in step timing mode.");
    if (this.state !== "waiting-for-trigger") throw new RunConflictError(`The run is in state ${this.state} and has no step waiting.`);
    this.state = "playing";
    try {
      await this.playPrepared(this.ordered[this.position]);
    } catch (error) {
      await this.stop();
      throw error;
    }
    this.position += 1;
    if (this.state !== "playing") return;
    if (this.position >= this.ordered.length) await this.finish();
    else this.state = "waiting-for-trigger";
  }

  /** Stops the run: remaining steps are reported as not-played and the run is never a pass (SIM-PRN-09). */
  public async abandon(): Promise<void> {
    if (!(["ready", "playing", "waiting-for-trigger"] as RunState[]).includes(this.state)) {
      throw new RunConflictError(`The run is in state ${this.state} and cannot be abandoned.`);
    }
    // Both lines run before the first await, so a caller that does not wait still sees the run abandoned.
    this.state = "abandoned";
    this.abort.abort();
    await this.finalize();
  }

  /** Returns every mock this run used to its seed state: no fault, no clock, no engine-played items (FR-015). */
  public async reset(): Promise<void> {
    if (!TERMINAL.includes(this.state)) throw new RunConflictError(`The run is in state ${this.state}, which does not allow a reset.`);
    await this.finalization;
    for (const handle of this.handles.values()) await this.client.reset(handle);
    if (this.proxyTouched) await this.putProxyFault("none");
    this.state = "reset";
  }

  public whenFinished(): Promise<void> {
    return this.done;
  }

  public mockRuns(): ReadonlyMap<string, MockRunHandle> {
    return this.handles;
  }

  /**
   * In process only: the credentials the engine gave a connector's service identity on the mock runs it made (one for
   * each SYS-013 run, one for each acting user's SYS-023 run). A caller points the connector's credential source at one.
   * Each is valid on its own run and nowhere else.
   */
  public connectorAccess(): readonly ConnectorGrant[] {
    return this.connectorGrants.map((grant) => ({ ...grant }));
  }

  /** Entries for the steps handled so far, in file order. */
  public log(): RunLogEntry[] {
    return this.entries.filter((entry): entry is RunLogEntry => entry !== undefined);
  }

  public status(): RunStatus {
    return {
      runId: this.runId,
      scenarioId: this.scenarioId,
      state: this.state,
      timingMode: this.timingMode,
      environmentMode: "simulated",
      targetProfile: this.targetProfile,
      packVersion: packVersion(),
      nextStepIndex: this.position + 1,
      stepCount: this.ordered.length,
      played: this.log().filter((entry) => entry.outcome === "played"),
    };
  }

  public report(): RunReport {
    const events = this.ordered.map((prepared) => this.entries[prepared.index - 1] ?? this.notPlayed(prepared))
      .sort((first, second) => first.stepIndex - second.stepIndex);
    const expectations = checkExpectations(this.scenario.expect ?? [], this.checkContext(events));
    return {
      runId: this.runId,
      scenario: this.scenario.scenario,
      scenarioId: this.scenarioId,
      timingMode: this.timingMode,
      environmentMode: "simulated",
      targetProfile: this.targetProfile,
      packVersion: packVersion(),
      startedAt: this.startedAt,
      finishedAt: this.finishedAt ?? new Date().toISOString(),
      events,
      expectations,
      ...(this.probe ? { probe: this.probe } : {}),
      result: computeRunResult({ events, expectations, probe: this.probe, state: this.state }),
      marker: "SIMULATED DATA",
      evidenceLabel: "early warning, not evidence",
      trace: this.scenario.trace,
    };
  }

  /** Writes the report next to the run log and returns its path. Throws if the restricted-content guard refuses it. */
  public writeReport(): string {
    return writeRunReport(this.environment.outputFolder, this.report(), this.guard);
  }

  private checkContext(events: RunLogEntry[]): CheckContext {
    const steps: StepFacts[] = this.ordered.map(({ step, index, simulatedMs }) => ({ id: step.id, index, eventType: step.event, simulatedMs }))
      .sort((first, second) => first.index - second.index);
    return {
      steps, events, probe: this.probe, directCallReplies: this.directCallReplies,
      state: this.state === "abandoned" || this.state === "stopped" ? this.state : "finished",
    };
  }

  private async playAll(): Promise<void> {
    const startMs = this.clock.now();
    const offsets = planOffsets(this.ordered.map((prepared) => prepared.simulatedMs), this.today.getTime(), this.timingMode as "live" | "fast");
    const plan = this.ordered.map((prepared, position) => ({
      offsetMs: offsets[position],
      play: async () => { await this.playPrepared(prepared); this.position = position + 1; },
    }));
    try {
      await runOnSchedule(plan, this.clock, startMs, this.abort.signal);
      if (this.state === "playing") await this.finish();
      else await this.finalize();
    } catch {
      await this.stop();
    }
  }

  private async playPrepared(prepared: PreparedStep): Promise<void> {
    const play = this.execute(prepared);
    this.inFlight = play.then(() => undefined, () => undefined);
    const result = await play;
    // A reply that arrives after the run was abandoned is discarded: the step stays not-played (SIM-PRN-09).
    if (this.state === "abandoned") {
      this.entries[prepared.index - 1] = this.notPlayed(prepared);
      return;
    }
    const entry = this.entryFor(prepared, result);
    // Written first: if the restricted-content guard refuses the line, the step is not recorded as played.
    this.writer.append(entry);
    this.entries[prepared.index - 1] = entry;
  }

  private entryFor(prepared: PreparedStep, result: StepResult): RunLogEntry {
    const action = resolveAction(prepared.step.event, prepared.step.action);
    return {
      simulatedTime: prepared.simulatedTime,
      realTime: new Date().toISOString(),
      stepIndex: prepared.index,
      eventType: prepared.step.event,
      ...(action ? { action } : {}),
      target: result.target,
      outcome: result.outcome,
      ...(result.reason ? { reason: result.reason } : {}),
      requestIdentifier: result.requestIdentifier,
      personIds: result.personIds,
      itemIds: result.itemIds,
    };
  }

  private notPlayed(prepared: PreparedStep): RunLogEntry {
    const event = this.eventFor(prepared, randomUUID());
    return this.entryFor(prepared, {
      outcome: "not-played", requestIdentifier: event.requestIdentifier, target: this.targetOf(prepared.step),
      personIds: personIdsOf(event.people), itemIds: event.items.map((item) => item.itemId),
    });
  }

  private targetOf(step: ScenarioStep): string {
    return targetFor(step.event, resolveAction(step.event, step.action), this.targetProfile, { system: step.system });
  }

  private eventFor(prepared: PreparedStep, requestIdentifier: string): EngineEvent {
    return buildEngineEvent({
      step: prepared.step, stepIndex: prepared.index, scenarioRunId: this.runId, simulatedTime: prepared.simulatedTime,
      requestIdentifier, context: this.context, references: this.requestIdentifiers, today: this.today,
    });
  }

  private async execute(prepared: PreparedStep): Promise<StepResult> {
    const { step } = prepared;
    const requestIdentifier = randomUUID();
    const event = this.eventFor(prepared, requestIdentifier);
    const base = { requestIdentifier, target: this.targetOf(step), personIds: personIdsOf(event.people), itemIds: event.items.map((item) => item.itemId) };
    const delivery = await this.deliver(prepared, event, routeFor(step, this.targetProfile));
    if (step.id !== undefined && delivery.outcome === "played") this.requestIdentifiers[step.id] = requestIdentifier;
    return { ...base, ...delivery };
  }

  private async deliver(prepared: PreparedStep, event: EngineEvent, route: Route): Promise<Delivery> {
    switch (route.kind) {
      case "intake": return this.deliverToIntake(prepared, event, route.systemId);
      case "mock-fault": return this.setMockFault(prepared, event.requestIdentifier, route.systemId);
      case "tick": return this.tick(prepared, event);
      case "probe": return this.runProbeStep(prepared);
      case "proxy-fault": return this.setProxyFault(prepared);
      case "direct-call": return this.directCall(prepared, event.requestIdentifier);
      case "hub": return playHubAction(prepared.step, event.requestIdentifier);
    }
  }

  /** Sets or clears this run's fault on the direct-call proxy (FR-007, FR-026). */
  private async setProxyFault(prepared: PreparedStep): Promise<Delivery> {
    if (!this.environment.proxyUrl) return { outcome: "target-not-present", reason: "proxy-not-running" };
    const clock = await this.setClocks(prepared.simulatedTime);
    if (!clock.ok) return { outcome: "target-error", reason: clock.reason };
    const mode = prepared.step.action === "clear" ? "none" : prepared.step.fault ?? "none";
    if (!(await this.putProxyFault(mode))) return { outcome: "target-error", reason: "fault-refused" };
    this.proxyTouched = true;
    return { outcome: "played" };
  }

  /** The proxy keeps this run's fault by run identifier, so it can be set and released without touching another run's. */
  private async putProxyFault(mode: string): Promise<boolean> {
    try {
      const reply = await fetch(`${this.environment.proxyUrl}/v1/proxy/fault`, {
        method: "PUT",
        headers: { authorization: `Bearer ${this.environment.controlCredential}`, "content-type": "application/json" },
        body: JSON.stringify({ mode, scenarioRunId: this.runId }),
        signal: AbortSignal.timeout(this.replyTimeoutMs),
      });
      return reply.status === 204;
    } catch {
      return false;
    }
  }

  /** A direct call from the named user, through the proxy, with that user's own credential (FR-009, FR-026). */
  private async directCall(prepared: PreparedStep, requestIdentifier: string): Promise<Delivery> {
    if (!this.environment.proxyUrl) return { outcome: "target-not-present", reason: "proxy-not-running" };
    const handle = await this.handleFor("test-only-target", this.personaOf(prepared.step));
    if (!handle) return { outcome: "target-not-present", reason: "no-mock-run" };
    const clock = await this.setClocks(prepared.simulatedTime);
    if (!clock.ok) return { outcome: "target-error", reason: clock.reason };
    try {
      const reply = await fetch(`${this.environment.proxyUrl}/direct/${prepared.step.service}/health`, {
        headers: { authorization: `Bearer ${handle.credential}`, "x-scenario-run-id": this.runId, "x-request-id": requestIdentifier },
        signal: AbortSignal.timeout(this.replyTimeoutMs),
      });
      await reply.arrayBuffer();
      if (prepared.step.id !== undefined) this.directCallReplies.set(prepared.step.id, { status: reply.status, retryAfter: reply.headers.has("retry-after") });
      return { outcome: "played" };
    } catch {
      return { outcome: "target-error", reason: "proxy-unreachable" };
    }
  }

  private personaOf(step: ScenarioStep): string {
    if (step.event !== "user.action" || step.user === undefined) return ENGINE_PERSONA;
    return this.context.peopleByAddress.get(step.user)?.personaId ?? ENGINE_PERSONA;
  }

  /** One mock run per system, and per acting user: a user's action goes through a run made with that user's persona. */
  private async handleFor(systemId: string, personaId: string): Promise<MockRunHandle | undefined> {
    const key = personaId === ENGINE_PERSONA ? systemId : `${systemId}|${personaId}`;
    const existing = this.handles.get(key);
    if (existing) return existing;
    const handle = await this.client.createRun(personaId, seedForSystem(systemId), systemId);
    if (handle) {
      this.handles.set(key, handle);
      this.grantConnectorAccess(handle);
    }
    return handle;
  }

  /** A run for SYS-013 or SYS-023 also gets a credential for that system's connector identity, issued on that run alone. */
  private grantConnectorAccess(handle: MockRunHandle): void {
    const personaId = CONNECTOR_PERSONAS[handle.systemId];
    if (personaId === undefined) return;
    const issued = this.environment.manager.issueFixedPersonaCredential(handle.runId, personaId);
    if (issued) this.connectorGrants.push({ systemId: handle.systemId, runId: handle.runId, credential: issued.credential });
  }

  /** Sets the simulated time on every mock run of this scenario run before the event (FR-005). */
  private async setClocks(simulatedTime: string): Promise<ClockReply> {
    const rate = clockRate(this.timingMode);
    for (const handle of this.handles.values()) {
      const reply = await this.client.setClock(handle, simulatedTime, rate);
      if (!reply.ok) return reply;
    }
    return { ok: true };
  }

  private async deliverToIntake(prepared: PreparedStep, event: EngineEvent, systemId: string): Promise<Delivery> {
    const handle = await this.handleFor(systemId, this.personaOf(prepared.step));
    if (!handle) return { outcome: "target-not-present", reason: "no-mock-run" };
    const clock = await this.setClocks(prepared.simulatedTime);
    if (!clock.ok) return { outcome: "target-error", reason: clock.reason };
    return deliverEvent(this.client, handle, event, this.replyTimeoutMs);
  }

  private async setMockFault(prepared: PreparedStep, requestIdentifier: string, systemId: string): Promise<Delivery> {
    const handle = await this.handleFor(systemId, ENGINE_PERSONA);
    if (!handle) return { outcome: "target-not-present", reason: "no-mock-run" };
    const clock = await this.setClocks(prepared.simulatedTime);
    if (!clock.ok) return { outcome: "target-error", reason: clock.reason };
    const mode = prepared.step.action === "clear" ? "none" : prepared.step.fault ?? "none";
    if (!(await this.client.setFault(handle, mode, requestIdentifier))) return { outcome: "target-error", reason: "fault-refused" };
    if (mode === "none") this.faultedSystems.delete(systemId);
    else this.faultedSystems.set(systemId, handle);
    return { outcome: "played" };
  }

  /** Runs the retail-side probe at this step's time; the run keeps only its result and report id (FR-025). */
  private async runProbeStep(prepared: PreparedStep): Promise<Delivery> {
    const clock = await this.setClocks(prepared.simulatedTime);
    if (!clock.ok) return { outcome: "target-error", reason: clock.reason };
    const report = await runProbe(createProbeOptions({
      environment: this.environment, profile: this.targetProfile, runId: this.runId, faultedSystems: new Set(this.faultedSystems.keys()),
    }));
    this.environment.probeReports.set(report.probeReportId, report);
    this.probe = { result: report.result, probeReportId: report.probeReportId };
    return { outcome: "played" };
  }

  private async tick(prepared: PreparedStep, event: EngineEvent): Promise<Delivery> {
    const clock = await this.setClocks(prepared.simulatedTime);
    if (!clock.ok) return { outcome: "target-error", reason: clock.reason };
    const testOnly = this.targetProfile === "test-only-target";
    const jobs = testOnly ? this.environment.testOnlyTarget.jobs : this.environment.localJobs;
    // An unregistered job is only found out now, at play time (CHK029).
    // The run's grants go to the job in process only (F-045 CR-F045-06); nothing here writes them to the log.
    if (!jobs.trigger(prepared.step.job ?? "", new Date(prepared.simulatedMs), this.connectorAccess())) return { outcome: "target-not-present", reason: "job-not-registered" };
    if (testOnly) this.environment.testOnlyTarget.record(event);
    return { outcome: "played" };
  }

  private async finish(): Promise<void> {
    if (this.state === "playing" || this.state === "waiting-for-trigger") this.state = "finished";
    await this.finalize();
  }

  private async stop(): Promise<void> {
    this.state = "stopped";
    this.abort.abort();
    await this.finalize();
  }

  /** Once, when the run ends in any way: the faults it set are cleared, the rest of the log written, the report made. */
  private finalize(): Promise<void> {
    this.finalization ??= this.doFinalize();
    return this.finalization;
  }

  private async doFinalize(): Promise<void> {
    await this.inFlight;
    try {
      for (const [systemId, handle] of this.faultedSystems) {
        await this.client.setFault(handle, "none");
        this.faultedSystems.delete(systemId);
      }
      if (this.proxyTouched) await this.putProxyFault("none");
      for (const prepared of this.ordered) {
        const entry = this.entries[prepared.index - 1] ?? this.notPlayed(prepared);
        if (this.entries[prepared.index - 1] === undefined) { this.entries[prepared.index - 1] = entry; this.writer.append(entry); }
      }
      this.finishedAt = new Date().toISOString();
      this.writeReport();
    } catch {
      // A failure to tidy up must not hide how the run ended; the report is rebuilt, and refused again, on request.
    }
    this.resolveDone();
  }
}

function personIdsOf(people: Array<{ personId: string }>): string[] {
  return [...new Set(people.map((person) => person.personId))];
}

/** Reads, validates and starts a scenario file; in live and fast timing modes it waits for the run to end. */
export async function playScenarioById(
  environment: SimulationEnvironment, scenarioId: string, options: PlayOptions & { environmentMode?: string } = {},
): Promise<{ run: ScenarioRun; report: RunReport }> {
  assertSimulated(options.environmentMode ?? "simulated", options.timingMode);
  const scenario = validateScenario(readScenarioFile(scenarioId, options.scenarioRoot), options.context);
  const run = ScenarioRun.create(environment, scenarioId, scenario, options);
  await run.start();
  if (run.timingMode !== "step") await run.whenFinished();
  return { run, report: run.report() };
}
