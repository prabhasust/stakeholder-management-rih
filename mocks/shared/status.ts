// Payload-free status summaries for FR-011 and FR-015.
import type { FaultMode } from "./fault-modes";
import type { MockRequestLogEntry } from "./request-log";

// Defined here and re-exported by run-manager.ts, so the two files do not import each other (F-012 T064).
export type MockRunState = "created" | "ready" | "fault-active" | "reset" | "failed" | "ended";

export interface MockRunStatus {
  runId: string;
  state: MockRunState;
  faultMode: FaultMode;
  ready: boolean;
  simulatedClock?: { simulatedTime: string; rate: number };
  requestLog?: MockRequestLogEntry[];
}

/** Builds the visible status surface without records or payload values. */
export function createMockRunStatus(input: {
  runId: string;
  state: MockRunState;
  faultMode: FaultMode;
  simulatedClock?: { simulatedTime: string; rate: number };
  requestLog?: MockRequestLogEntry[];
}): MockRunStatus {
  return {
    runId: input.runId,
    state: input.state,
    faultMode: input.faultMode,
    ready: input.state === "ready" || input.state === "reset" || input.state === "fault-active",
    simulatedClock: input.simulatedClock,
    requestLog: input.requestLog,
  };
}
