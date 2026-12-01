// Port: start and check a flow (CON-09, SYS-007). The connector matches this by shape; the domain never imports it.
import type { DataClass, FailureCategory } from "../job";

export interface FlowField {
  value: unknown;
  dataClass: DataClass;
}

export interface FlowCallOptions {
  /** The run's request identifier, sent as `x-ms-client-request-id` (FR-004, IT-47). */
  requestIdentifier?: string;
  /** Fields a job would like to send. The connector's data-class filter decides which leave. */
  fields?: Record<string, FlowField>;
}

export interface FlowRunView {
  flowName: string;
  runName: string;
  status: "running" | "succeeded" | "failed" | "cancelled";
  startTime: string;
  endTime?: string;
  triggerName: string;
  clientTrackingId: string;
}

export interface FlowStartOutcome {
  run: FlowRunView;
  /** Names only, never values (CF-09). */
  omittedFieldNames: string[];
}

export type FlowRunnerResult<T> =
  | { status: "success"; operation: string; value: T; durationMilliseconds: number; retryCount: number }
  | {
      status: "failure";
      operation: string;
      error: { category: FailureCategory; retryable: boolean; retryAfterMilliseconds?: number; omittedFieldNames?: string[] };
      durationMilliseconds: number;
      retryCount: number;
    };

export interface FlowRunner {
  startFlow(flowName: string, clientTrackingId?: string, options?: FlowCallOptions): Promise<FlowRunnerResult<FlowStartOutcome>>;
  sendTick(flowName: string, options?: FlowCallOptions): Promise<FlowRunnerResult<FlowStartOutcome>>;
  getFlowRun(flowName: string, runName: string, options?: FlowCallOptions): Promise<FlowRunnerResult<FlowRunView>>;
  /** `open` while the connector holds back calls after repeated failure; items then wait. */
  circuitState(): "closed" | "open";
}
