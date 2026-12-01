// Seed access metadata for FR-008 and SYN-SEED-02.
import type { Sensitivity } from "./types";

export interface MockSeedItem {
  itemId: string;
  /** Present on flow-run items (content type 26) only. */
  kind?: "flow-run";
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  permittedViewers: string[];
  /** Absent on flow-run items, which carry start and end offsets instead. */
  dateOffset?: number;
  startOffsetMinutes?: number;
  endOffsetMinutes?: number;
  accessPlant?: boolean;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
  sentiment?: string | null;
  rebasingRuleId: string;
  simulatedMarking: true;
  dataClass?: "public" | "general" | "general-personal" | "opinion" | "sensitive" | "restricted" | "security";
}

export interface MockSeed {
  seedName: string;
  marker?: "SIMULATED DATA";
  packId: string;
  packVersion: string;
  targetSysId: string;
  targetConId: string;
  records: MockSeedItem[];
  questionSet?: unknown[];
  /** The flows seed (SYS-007) only: the flows the mock knows and the two fault fixtures, kept out of records. */
  flows?: Array<{ flowName: string; manualTriggerName: string; recurrenceTriggerName: string }>;
  faultFixtures?: Array<Record<string, unknown>>;
}

/** Creates access metadata for one seed item. */
export function createSeedAccessMetadata(
  scope: string,
  sensitivity: Sensitivity,
  responsiblePersonId = "MOCK-READONLY-PERSONA",
): { scope: string; sensitivity: Sensitivity; responsiblePersonId: string; permittedViewers: string[] } {
  return { scope, sensitivity, responsiblePersonId, permittedViewers: [responsiblePersonId] };
}
