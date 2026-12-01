// Flow run state for one flows mock run, kept in memory (FR-014). Built from the seed, so a reset
// returns it to the seed state.
import { rebaseMinutes } from "./rebase";
import { canViewSeedItem } from "./seed-access-check";

export type StoredRunStatus = "Running" | "Succeeded" | "Failed" | "Cancelled";

export interface FlowDefinition {
  flowName: string;
  manualTriggerName: string;
  recurrenceTriggerName: string;
}

export interface StoredFlowRun {
  flowName: string;
  name: string;
  status: StoredRunStatus;
  startTime: string;
  endTime?: string;
  triggerName: string;
  clientTrackingId: string;
  permittedViewers: string[];
}

/** The parts of a flows seed (`sys-007.json`) the mock reads. */
export interface FlowsSeedShape {
  flows?: FlowDefinition[];
  records?: ReadonlyArray<SeedRecord>;
}

// A record is a flow run, or one of the seed's two fault fixtures (`faultFixtureId` is set), as in every seed.
interface SeedRecord {
  startOffsetMinutes?: number;
  endOffsetMinutes?: number;
  permittedViewers: string[];
  mockSeedForm: Record<string, unknown> & {
    flowName?: string;
    name?: string;
    status?: StoredRunStatus;
    triggerName?: string;
    clientTrackingId?: string;
    faultFixtureId?: string;
    fault?: string;
  };
}

const isFaultFixture = (record: SeedRecord): boolean => record.mockSeedForm.faultFixtureId !== undefined;

export class FlowState {
  private readonly runs: StoredFlowRun[] = [];
  private startedCount = 0;

  public constructor(private readonly seed: FlowsSeedShape, anchor: Date) {
    // The fault fixtures are not runs: they are used only when a fault asks for them.
    for (const record of (this.seed.records ?? []).filter((candidate) => !isFaultFixture(candidate))) {
      const form = record.mockSeedForm as Required<Pick<SeedRecord["mockSeedForm"], "flowName" | "name" | "status" | "triggerName" | "clientTrackingId">>;
      this.runs.push({
        flowName: form.flowName,
        name: form.name,
        status: form.status,
        startTime: rebaseMinutes(anchor, record.startOffsetMinutes ?? 0),
        endTime: record.endOffsetMinutes === undefined ? undefined : rebaseMinutes(anchor, record.endOffsetMinutes),
        triggerName: form.triggerName,
        clientTrackingId: form.clientTrackingId,
        permittedViewers: [...record.permittedViewers],
      });
    }
  }

  public flows(): FlowDefinition[] {
    return this.seed.flows ?? [];
  }

  public findFlow(flowName: string): FlowDefinition | undefined {
    return this.flows().find((flow) => flow.flowName === flowName);
  }

  /** The malformed fault fixture, which the `bad_data` fault returns in place of a real run. */
  public malformedFixture(): Record<string, unknown> {
    return this.seed.records?.find((record) => isFaultFixture(record) && record.mockSeedForm.fault === "malformed")?.mockSeedForm
      ?? { unexpected: "shape" };
  }

  /** Runs of one flow the persona may see, newest first. A started run settles when it is first read. */
  public listRuns(flowName: string, personaId: string, now: Date): StoredFlowRun[] {
    return this.runs
      .filter((run) => run.flowName === flowName && canViewSeedItem(run, personaId))
      .map((run) => this.settle(run, now))
      .sort((a, b) => b.startTime.localeCompare(a.startTime));
  }

  public getRun(flowName: string, runName: string, personaId: string, now: Date): StoredFlowRun | undefined {
    const run = this.runs.find((candidate) => candidate.flowName === flowName && candidate.name === runName);
    return run && canViewSeedItem(run, personaId) ? this.settle(run, now) : undefined;
  }

  public findByTrackingId(flowName: string, clientTrackingId: string): StoredFlowRun | undefined {
    return this.runs.find((run) => run.flowName === flowName && run.clientTrackingId === clientTrackingId);
  }

  /** Adds a run in state Running, visible to the persona that started it. */
  public startRun(flowName: string, triggerName: string, clientTrackingId: string, personaId: string, now: Date): StoredFlowRun {
    this.startedCount += 1;
    const run: StoredFlowRun = {
      flowName,
      name: `mock-run-${String(this.startedCount).padStart(4, "0")}`,
      status: "Running",
      startTime: now.toISOString(),
      triggerName,
      clientTrackingId,
      permittedViewers: [personaId],
    };
    this.runs.push(run);
    return { ...run };
  }

  // The mock completes a started run the first time it is read; real run timing is left out (LIMITS.md).
  private settle(run: StoredFlowRun, now: Date): StoredFlowRun {
    if (run.status === "Running") {
      run.status = "Succeeded";
      run.endTime = now.toISOString();
    }
    return { ...run };
  }
}
