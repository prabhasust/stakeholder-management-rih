// Seed access metadata for FR-008 and SYN-SEED-02.
import type { Sensitivity } from "./types";

export interface MockSeedItem {
  itemId: string;
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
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
}

/** Creates access metadata for one seed item. */
export function createSeedAccessMetadata(
  scope: string,
  sensitivity: Sensitivity,
  responsiblePersonId = "MOCK-READONLY-PERSONA",
): { scope: string; sensitivity: Sensitivity; responsiblePersonId: string; permittedViewers: string[] } {
  return { scope, sensitivity, responsiblePersonId, permittedViewers: [responsiblePersonId] };
}
