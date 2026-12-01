// Payload-free status summaries for FR-011 and FR-015.
import type { FaultMode } from "./fault-modes";
import type { MockRunState } from "./run-manager";
import type { MockRequestLogEntry } from "./request-log";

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
