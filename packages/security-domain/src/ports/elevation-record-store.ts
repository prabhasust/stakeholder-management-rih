import type { ElevationRequestRecord, ElevationStepRecord } from "./records";

/**
 * The audit record of elevations (FR-008). It can add and read, nothing else:
 * there is no update and no delete, so no code can rewrite a request or a step.
 */
export interface ElevationRecordStore {
  /** Refuses a request whose `requestId` is already stored. */
  appendRequest(record: ElevationRequestRecord): Promise<void>;
  /** Refuses a step whose `stepId` is already stored, or whose request does not exist. */
  appendStep(record: ElevationStepRecord): Promise<void>;
  readRequest(requestId: string): Promise<ElevationRequestRecord | undefined>;
  /** The steps of one request, in the order they were appended. */
  readSteps(requestId: string): Promise<ElevationStepRecord[]>;
  listRequests(): Promise<ElevationRequestRecord[]>;
}
